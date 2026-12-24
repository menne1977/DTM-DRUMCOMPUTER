// DTM Drumcomputer, Copyright (C) 2026 menne1977. SPDX-License-Identifier: AGPL-3.0-only
#pragma once
// Klangmaschine: Samples, Kanalzüge, Hall, Kompressor, Limiter. Klingt wie die Web-Fassung (web/app.js, class Engine).
#include <juce_audio_formats/juce_audio_formats.h>
#include <juce_dsp/juce_dsp.h>
#include <array>
#include <map>
#include <memory>
#include <mutex>
#include <vector>

constexpr int NP = 23;
enum { crashL, crashR, china, splash, ride, bell, hho, hhc, hhp, tom1, tom2, tom3, tom4, snare, sideP, kickR, kickL, cowbell, tamb, clapP, shaker, conga, tumba };
inline const char* const IDS[NP] = { "crashL","crashR","china","splash","ride","bell","hho","hhc","hhp","tom1","tom2","tom3","tom4","snare","side","kickR","kickL","cowbell","tamb","clap","shaker","conga","tumba" };
inline const char* const NAMES[NP] = { "Crash 1","Crash 2","China","Splash","Ride","Ride-Glocke","Hi-Hat offen","Hi-Hat zu","Hi-Hat Fuss","Tom 1","Tom 2","Tom 3","Standtom","Snare","Rimclick","Kick 1","Kick 2","Cowbell","Tamburin","Clap","Shaker","Conga hoch","Conga tief" };
constexpr int NOTE[NP] = { 49,57,52,55,51,53,46,42,44,50,47,45,41,38,37,36,35,56,54,39,82,63,64 };
constexpr float BASEDB[NP] = { -9,-9,-10,-11,-11,-12,-12,-13,-17,-3,-3,-3,-2,-1,-9,0,0,-13,-15,-8,-16,-8,-6 };
constexpr float FULLNESS[NP] = { .2f,.22f,.21f,.21f,.2f,.17f,.22f,.19f,.19f,.21f,.21f,.28f,.22f,.25f,.13f,.25f,.24f,.3f,.2f,.17f,.17f,.35f,.35f };
constexpr int GROUP[NP] = { 5,5,5,5,6,6,3,3,3,4,4,4,4,2,2,1,1,7,7,7,7,7,7 }; // Einzelausgänge
constexpr int NBUS = 8;
inline float dbg (float x) { return std::pow (10.0f, x / 20.0f); }
inline float toDb (float x) { return 20.0f * std::log10 (juce::jmax (1e-9f, x)); }

struct Smp { std::vector<int16_t> d; int n = 0; double rate = 48000; float g = 1, rms = .2f, pk = 0; int on = 0; };
struct Set { std::vector<Smp> s; float even = 1; juce::String src; };
using SetP = std::shared_ptr<const Set>;

// ---------------------------------------------------------------- Samples laden
struct Library
{
    static juce::File userDir()
    {
        if (auto t = juce::SystemStats::getEnvironmentVariable ("DTM_USER", {}); t.isNotEmpty()) return juce::File (t);
        return juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
               #if JUCE_MAC
                .getChildFile ("Application Support")
               #endif
                .getChildFile ("DTM Drumcomputer");
    }
    static juce::File kitsDir()
    {
        static juce::File found = []
        {
            if (auto t = juce::SystemStats::getEnvironmentVariable ("DTM_KITS", {}); t.isNotEmpty()) return juce::File (t);
            auto f = juce::File::getSpecialLocation (juce::File::currentExecutableFile);
            for (int i = 0; i < 5; ++i)
            {
                f = f.getParentDirectory();
                for (auto* c : { "Resources/kits", "kits" })
                    if (f.getChildFile (c).getChildFile ("metal").isDirectory()) return f.getChildFile (c);
            }
           #if JUCE_MAC   // Das AU benutzt die Klänge aus dem VST3
            for (auto* b : { "~/Library", "/Library" })
                if (auto k = juce::File (b).getChildFile ("Audio/Plug-Ins/VST3/DTM Drumcomputer.vst3/Contents/Resources/kits"); k.isDirectory()) return k;
           #endif
            return userDir().getChildFile ("kits");
        }();
        return found;
    }
    static juce::File folder (const juce::String& kit)
    {
        auto own = userDir().getChildFile ("Eigene").getChildFile (kit);
        return own.isDirectory() ? own : kitsDir().getChildFile (kit);
    }
    static bool read (std::unique_ptr<juce::AudioFormatReader> r, Smp& o)
    {
        if (r == nullptr || r->lengthInSamples < 16) return false;
        const int n = (int) std::min<juce::int64> (r->lengthInSamples, (juce::int64) (r->sampleRate * 12));
        juce::AudioBuffer<float> b (2, n);
        if (! r->read (&b, 0, n, 0, true, true)) return false;
        const bool mono = r->numChannels < 2;
        if (mono) b.copyFrom (1, 0, b, 0, 0, n);
        o.n = n; o.rate = r->sampleRate; o.d.resize ((size_t) n * 2);
        const float* L = b.getReadPointer (0); const float* R = b.getReadPointer (1);
        for (int i = 0; i < n; ++i) { o.d[(size_t) i * 2] = (int16_t) (juce::jlimit (-1.f, 1.f, L[i]) * 32767.f); o.d[(size_t) i * 2 + 1] = (int16_t) (juce::jlimit (-1.f, 1.f, R[i]) * 32767.f); }
        const int N = juce::jmin (n, (int) o.rate); float pk = 0;
        for (int i = 0; i < N; ++i) pk = juce::jmax (pk, std::abs (L[i]), std::abs (R[i]));
        int on = 0; while (on < N && std::abs (L[on]) < pk * .05f && std::abs (R[on]) < pk * .05f) ++on;
        double q = 0; const int Q = juce::jmin (n - on, (int) (o.rate * .08));
        for (int i = on; i < on + Q; ++i) q += (double) L[i] * L[i] + (double) R[i] * R[i];
        o.pk = pk; o.g = (pk > 0 ? .94f / pk : 1.f) * (mono ? .7071f : 1.f); o.on = juce::jmax (0, on - (int) (.0012 * o.rate));
        o.rms = pk > 0 && Q > 0 ? (float) std::sqrt (q / Q / 2) / pk * (mono ? .9f : 1.f) : .2f;
        return pk > 0;
    }
    static juce::AudioFormatManager& formats() { static juce::AudioFormatManager m; static bool once = (m.registerBasicFormats(), true); juce::ignoreUnused (once); return m; }
    static int numOf (const juce::File& f) { return f.getFileNameWithoutExtension().retainCharacters ("0123456789").getIntValue(); }

    static SetP load (const juce::String& kit, int p)
    {
        static std::mutex mx; static std::map<juce::String, std::weak_ptr<const Set>> cache;   // mehrere Plugin-Instanzen teilen sich die Samples
        const auto key = kit + "|" + IDS[p];
        const bool user = userDir().getChildFile ("Eigene").getChildFile (kit).isDirectory();
        if (! user) { std::lock_guard l (mx); if (auto s = cache[key].lock()) return s; }
        juce::Array<juce::File> files; auto dir = folder (kit);
        if (user) files = dir.getChildFile (IDS[p]).findChildFiles (juce::File::findFiles, false, "*.dat");
        else for (auto& f : dir.findChildFiles (juce::File::findFiles, false, juce::String (IDS[p]) + "*.flac"))
        {
            auto rest = f.getFileNameWithoutExtension().substring ((int) std::strlen (IDS[p]));
            if (rest.isNotEmpty() && rest.containsOnly ("0123456789")) files.add (f);
        }
        std::vector<std::pair<int, juce::File>> v; for (auto& f : files) v.push_back ({ user ? numOf (f) : f.getFileNameWithoutExtension().substring ((int) std::strlen (IDS[p])).getIntValue(), f });
        std::sort (v.begin(), v.end(), [] (auto& a, auto& b) { return a.first < b.first; });
        auto set = std::make_shared<Set>(); set->src = kit;
        for (auto& [n, f] : v)
        {
            Smp s; std::unique_ptr<juce::AudioFormatReader> r;
            if (user) r.reset (formats().createReaderFor (f.createInputStream())); else r.reset (formats().createReaderFor (f));
            if (read (std::move (r), s)) set->s.push_back (std::move (s));
        }
        if (set->s.empty()) return nullptr;
        if (user)
        {
            auto [a, b] = std::minmax_element (set->s.begin(), set->s.end(), [] (auto& x, auto& y) { return x.pk < y.pk; });
            if (b->pk > a->pk * 1.4f) std::stable_sort (set->s.begin(), set->s.end(), [] (auto& x, auto& y) { return x.pk < y.pk; });
        }
        set->even = juce::jlimit (.63f, 2.f, FULLNESS[p] / juce::jmax (.01f, set->s.back().rms));
        SetP out = set; if (! user) { std::lock_guard l (mx); cache[key] = out; }
        return out;
    }
};

// ---------------------------------------------------------------- Mixer-Werte
struct Mix
{
    struct Ch { float vol = 0, pan = 0, tune = 0, len = 100, lo = 0, hi = 0, rev = 100; bool mute = false, solo = false; } ch[NP];
    float vol = 0, rev = 12, size = 35, comp = 35, sat = 15, low = 0, mid = 0, high = 0;
    bool multi = false;
};

struct Biquad
{
    float b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, z[2][2] = {};
    enum Type { lowShelf, highShelf, peak, highPass };
    void set (Type t, double sr, double f, double db, double Q = 1)
    {
        const double A = std::pow (10.0, db / 40), w = juce::MathConstants<double>::twoPi * juce::jmin (f, sr * .49) / sr, c = std::cos (w), s = std::sin (w);
        double B0, B1, B2, A0, A1, A2;
        if (t == lowShelf || t == highShelf)
        {
            const double al = s / 2 * std::sqrt (2.0), k = 2 * std::sqrt (A) * al, m = t == lowShelf ? 1 : -1;
            B0 = A * ((A + 1) - m * (A - 1) * c + k); B1 = m * 2 * A * ((A - 1) - m * (A + 1) * c); B2 = A * ((A + 1) - m * (A - 1) * c - k);
            A0 = (A + 1) + m * (A - 1) * c + k; A1 = -m * 2 * ((A - 1) + m * (A + 1) * c); A2 = (A + 1) + m * (A - 1) * c - k;
        }
        else if (t == peak) { const double al = s / (2 * Q); B0 = 1 + al * A; B1 = -2 * c; B2 = 1 - al * A; A0 = 1 + al / A; A1 = -2 * c; A2 = 1 - al / A; }
        else { const double al = s / (2 * std::pow (10.0, Q / 20)); B0 = (1 + c) / 2; B1 = -(1 + c); B2 = B0; A0 = 1 + al; A1 = -2 * c; A2 = 1 - al; }
        b0 = (float) (B0 / A0); b1 = (float) (B1 / A0); b2 = (float) (B2 / A0); a1 = (float) (A1 / A0); a2 = (float) (A2 / A0);
    }
    void run (float* const* x, int n)
    {
        for (int c = 0; c < 2; ++c)
        {
            float z1 = z[c][0], z2 = z[c][1]; float* d = x[c];
            for (int i = 0; i < n; ++i) { const float in = d[i], o = b0 * in + z1; z1 = b1 * in - a1 * o + z2; z2 = b2 * in - a2 * o; d[i] = o; }
            z[c][0] = std::abs (z1) < 1e-15f ? 0 : z1; z[c][1] = std::abs (z2) < 1e-15f ? 0 : z2;
        }
    }
};

// Kompressor mit derselben Kennlinie und Regelzeit wie im Web-Audio-Standard, damit beide Fassungen gleich klingen
struct Comp
{
    double sr = 48000; float thr = -24, knee = 30, ratio = 12, attack = .003f, release = .25f; int look = 0;
    float K = 5, linThr = 1, slope = 1, kneeDb = 0, yKneeDb = 0, kneeLin = 1, makeup = 1, det = 0, gain = 1, maxAtt = -1; float kA = 0, kB = 0, kC = 0, kD = 0, kE = 0;
    std::vector<float> dl[2]; int wp = 0; float lt = 1e9f, lr = 0;
    void prepare (double s, double lookSec) { sr = s; look = (int) (lookSec * s); for (auto& d : dl) d.assign ((size_t) look + 1, 0.f); wp = 0; det = 0; gain = 1; maxAtt = -1; lt = 1e9f; }
    float curve (float x, float k) const { return x < linThr ? x : linThr + (1 - std::exp (-k * (x - linThr))) / k; }
    float slopeAt (float x, float k) const { if (x < linThr) return 1; const float x2 = x * 1.001f; return (toDb (curve (x2, k)) - toDb (curve (x, k))) / (toDb (x2) - toDb (x)); }
    float saturate (float x) const { return x < kneeLin ? curve (x, K) : dbg (yKneeDb + slope * (toDb (x) - kneeDb)); }
    void update()
    {
        if (thr == lt && ratio == lr) return; lt = thr; lr = ratio;
        linThr = dbg (thr); slope = 1 / ratio; const float x = dbg (thr + knee); float lo = .1f, hi = 10000, k = 5;
        for (int i = 0; i < 15; ++i) { if (slopeAt (x, k) < slope) hi = k; else lo = k; k = std::sqrt (lo * hi); }
        K = k; kneeDb = thr + knee; kneeLin = x; yKneeDb = toDb (curve (x, K));
        makeup = std::pow (1 / saturate (1), .6f);
        const double rf = sr * release, y1 = rf * .09, y2 = rf * .16, y3 = rf * .42, y4 = rf * .98;
        kA = (float) (y1); 
        kB = (float) (-1.5788320352845888 * y1 + 2.3305837032074286 * y2 - 0.9141194204840429 * y3 + 0.1623677525612032 * y4);
        kC = (float) (0.5334142869106424 * y1 - 1.272736789213631 * y2 + 0.9258856042207512 * y3 - 0.18656310191776226 * y4);
        kD = (float) (0.08783463138207234 * y1 - 0.1694162967925622 * y2 + 0.08588057951595272 * y3 - 0.00429891410546283 * y4);
        kE = (float) (-0.042416883008123074 * y1 + 0.1115693827987602 * y2 - 0.09764676325265872 * y3 + 0.028494263462021576 * y4);
    }
    void run (float* const* x, int n)
    {
        update(); const float satRel = .0025f * (float) sr, attF = juce::jmax (1.f, attack * (float) sr); const float hp = juce::MathConstants<float>::halfPi;
        for (int s = 0; s < n; s += 32)
        {
            const int m = juce::jmin (32, n - s); if (! std::isfinite (det)) det = 1; if (! std::isfinite (gain)) gain = 1;
            const float want = std::asin (juce::jlimit (0.f, 1.f, det)) / hp; const bool rel = want > gain; float rate; float diff = toDb (gain / juce::jmax (1e-6f, want));
            if (rel) { maxAtt = -1; const float q = .25f * (juce::jlimit (-12.f, 0.f, diff) + 12), q2 = q * q; rate = dbg (5 / juce::jmax (1.f, kA + kB * q + kC * q2 + kD * q2 * q + kE * q2 * q2)); }
            else { if (maxAtt == -1 || maxAtt < diff) maxAtt = diff; rate = 1 - std::pow (.25f / juce::jmax (.5f, maxAtt), 1 / attF); }
            for (int i = s; i < s + m; ++i)
            {
                const float a = juce::jmax (std::abs (x[0][i]), std::abs (x[1][i])), at = a <= .0001f ? 1 : saturate (a) / a;
                const float r2 = at > det ? dbg (juce::jmax (2.f, -toDb (at)) / satRel) - 1 : 1; det = juce::jmin (1.f, det + (at - det) * r2);
                if (rate < 1) gain += (want - gain) * rate; else gain = juce::jmin (1.f, gain * rate);
                const float g = makeup * std::sin (hp * gain); const int rp = look ? (wp + 1) % (look + 1) : wp;
                for (int c = 0; c < 2; ++c) { dl[c][(size_t) wp] = x[c][i]; x[c][i] = dl[c][(size_t) rp] * g; }
                wp = look ? (wp + 1) % (look + 1) : 0;
            }
        }
    }
};

struct Ev { int off; int p; float v; };

class Engine
{
public:
    static constexpr int CH = 256;
    std::array<SetP, NP> sets;
    Mix mix;
    std::atomic<float> level { 0 };

    void prepare (double s)
    {
        sr = s; for (auto& v : voices) v = {}; cp.prepare (s, 0); lim.prepare (s, .0015); cp.knee = 30; cp.attack = .012f; cp.release = .11f;
        lim.thr = -3; lim.knee = 2; lim.ratio = 20; lim.attack = .001f; lim.release = .07f;
        os = std::make_unique<juce::dsp::Oversampling<float>> (2, 1, juce::dsp::Oversampling<float>::filterHalfBandPolyphaseIIR, true, false); os->initProcessing (CH);
        conv = std::make_unique<juce::dsp::Convolution> (juce::dsp::Convolution::NonUniform { 512 }); conv->prepare ({ s, CH, 2 });
        hp.set (Biquad::highPass, s, 180, 0, 1); ready = false; irSize = -1; last.fill (-1); for (auto& c : st) c = {};
        for (auto& b : { &hp, &lo, &mi, &hi }) std::memset (b->z, 0, sizeof (b->z));
        clicks.fill ({}); setSize (mix.size);
    }
    int latency() const { return lim.look; }
    void setSize (float z)   // nicht im Audio-Thread aufrufen
    {
        if (z == irSize || conv == nullptr) return; irSize = z;
        const double T = .25 + z / 100 * 2.6; const int N = (int) (sr * T * 1.2); juce::AudioBuffer<float> b (2, N); b.clear(); double sd = 7;
        auto R = [&] { sd = std::fmod (sd * 16807, 2147483647.0); return sd / 1073741823.5 - 1; };
        for (int q = 0; q < 2; ++q)
        {
            auto* d = b.getWritePointer (q); double y = 0; const int pre = (int) (sr * (.004 + .018 * z / 100));
            for (int i = pre; i < N; ++i) { const double u = (i - pre) / sr; y += (R() - y) * (.75 - .55 * juce::jmin (1.0, u / T)); d[i] = (float) (y * std::pow (10.0, -3 * u / T)); }
            for (int e = 0; e < 9; ++e) d[(int) (sr * (.003 + (e + 1 + q * .4) * (.004 + .008 * z / 100)))] += (float) ((e % 2 ? -1 : 1) * (1.2 - e * .12));
        }
        double en = 0; for (int i = 0; i < N; ++i) en += (double) b.getSample (0, i) * b.getSample (0, i); b.applyGain ((float) (1 / std::sqrt (en)));
        irLen = N; conv->loadImpulseResponse (std::move (b), sr, juce::dsp::Convolution::Stereo::yes, juce::dsp::Convolution::Trim::no, juce::dsp::Convolution::Normalise::no);
    }
    bool irReady() const { return conv->getCurrentIRSize() >= irLen; }

    void click (bool high, int off) { for (auto& c : clicks) if (c.left <= 0) { c = { off, (int) (.06 * sr), 0.0, high ? 1760.0 : 1180.0 }; return; } }
    void hush (float tc) { for (auto& v : voices) if (v.s != nullptr) fade (v, tc); }
    int active() const { int n = 0; for (auto& v : voices) n += v.s != nullptr; return n; }

    // out: Haupt-Stereo + optional Einzelausgänge (nullptr = nicht vorhanden). Schreibt (überschreibt) n Samples.
    void process (float* const (*out)[2], int n, const std::vector<Ev>& ev)
    {
        size_t k = 0; float peak = 0;
        for (int s = 0; s < n; s += CH)
        {
            const int m = juce::jmin (CH, n - s); std::memset (used, 0, sizeof (used)); int pos = 0;
            while (k < ev.size() && ev[k].off < s + m) { const int o = juce::jlimit (pos, m, ev[k].off - s); voicesTo (pos, o); pos = o; trigger (ev[k].p, ev[k].v); ++k; }
            voicesTo (pos, m); peak = juce::jmax (peak, chunk (out, s, m));
        }
        level.store (juce::jmax (peak, level.load() * .8f));
    }

private:
    struct Voice { SetP hold; const Smp* s = nullptr; double pos = 0, inc = 1; float amp = 0, env = 1, lenC = 1, fadeC = 1; int lenAt = -1, fadeLeft = -1, p = 0; bool fresh = false; };
    struct Strip { Biquad l, h; float lo = 99, hi = 99, gl[4] = {}, send = 0; int tail = 0; };
    struct Clk { int wait = 0, left = 0; double ph = 0, f = 0; };
    double sr = 48000; std::array<Voice, 96> voices; std::array<Strip, NP> st; std::array<int, NP> last; std::array<Clk, 8> clicks;
    float buf[NP][2][CH] {}; bool used[NP] {}; Biquad hp, lo, mi, hi; Comp cp, lim; juce::Random rnd { 4711 };
    std::unique_ptr<juce::dsp::Oversampling<float>> os; std::unique_ptr<juce::dsp::Convolution> conv; bool ready = false; float irSize = -1; int irLen = 0;
    float sm[7] = {}; // geglättet: wet, low, mid, high, thr, comp-Gain, vol

    void fade (Voice& v, float tc) { if (v.fadeLeft >= 0) return; v.fadeC = std::exp (-1.f / (tc * (float) sr)); v.fadeLeft = (int) (tc * 9 * sr); }
    void choke (int p, float tc) { for (auto& v : voices) if (v.s != nullptr && v.p == p) fade (v, tc); }
    void trigger (int p, float v)
    {
        auto& set = sets[(size_t) p]; if (set == nullptr || set->s.empty()) return; const int n = (int) set->s.size(); const auto& c = mix.ch[p];
        int k = juce::roundToInt (juce::jlimit (0.f, 1.f, (v - 15) / 108) * (n - 1) + (rnd.nextFloat() - .5f) * juce::jmax (1.f, n * .16f)); k = juce::jlimit (0, n - 1, k);
        if (k == last[(size_t) p] && n > 1) k = k ? k - 1 : 1; last[(size_t) p] = k; const auto& s = set->s[(size_t) k];
        if (p == hhc || p == hhp || p == hho) { choke (hho, .018f); if (p != hhc) choke (hhc, .02f); }
        else if (p == kickR || p == kickL) choke (p, .03f); else if (p <= bell) choke (p, .25f); else choke (p, .06f);
        Voice* o = nullptr; for (auto& x : voices) if (x.s == nullptr) { o = &x; break; }
        if (o == nullptr) { float b = 1e9f; for (auto& x : voices) if (x.amp * x.env < b) { b = x.amp * x.env; o = &x; } }
        *o = {}; o->hold = set; o->s = &s; o->p = p; o->pos = s.on; o->inc = std::pow (2.0, c.tune / 12.0) * s.rate / sr;
        o->amp = s.g * std::pow (v / 127.f, 1.55f) * set->even / 32768.f;
        if (c.len < 100) { const float L = c.len / 100; o->lenAt = (int) ((.01 + L * L * 1.2) * sr); o->lenC = std::exp (-1.f / ((.02f + L * .15f) * (float) sr)); }
    }
    void voicesTo (int a, int b)
    {
        if (b <= a) return;
        for (auto& v : voices)
        {
            if (v.s == nullptr) continue; const int p = v.p; if (! used[p]) { used[p] = true; std::memset (buf[p], 0, sizeof (buf[p])); }
            float* L = buf[p][0]; float* R = buf[p][1]; const int16_t* d = v.s->d.data(); const int n = v.s->n; bool end = false;
            for (int i = a; i < b; ++i)
            {
                const int q = (int) v.pos; if (q >= n - 1) { end = true; break; }
                if (v.lenAt >= 0) { if (v.lenAt > 0) --v.lenAt; else v.env *= v.lenC; }
                if (v.fadeLeft >= 0) { v.env *= v.fadeC; if (--v.fadeLeft < 0) { end = true; break; } }
                const float f = (float) (v.pos - q), g = v.amp * v.env;
                if (f == 0) { L[i] += d[q * 2] * g; R[i] += d[q * 2 + 1] * g; }
                else
                {
                    const int q0 = juce::jmax (0, q - 1), q2 = q + 1, q3 = juce::jmin (n - 1, q + 2);
                    for (int c = 0; c < 2; ++c)
                    {
                        const float y0 = d[q0 * 2 + c], y1 = d[q * 2 + c], y2 = d[q2 * 2 + c], y3 = d[q3 * 2 + c], c1 = .5f * (y2 - y0), c2 = y0 - 2.5f * y1 + 2 * y2 - .5f * y3, c3 = .5f * (y3 - y0) + 1.5f * (y1 - y2);
                        (c ? R : L)[i] += (((c3 * f + c2) * f + c1) * f + y1) * g;
                    }
                }
                v.pos += v.inc;
            }
            if (end || v.env < 1e-5f) { v.s = nullptr; v.hold = nullptr; }
        }
    }
    float chunk (float* const (*out)[2], int s, int n)
    {
        const float a = ready ? 1 - std::exp (-n / (float) (sr * .015)) : 1; float dry[2][CH] {}, snd[2][CH] {}; bool solo = false; for (auto& c : mix.ch) solo |= c.solo;
        for (int b = 1; b < NBUS; ++b) if (out[b][0] != nullptr) for (int c = 0; c < 2; ++c) std::memset (out[b][c] + s, 0, sizeof (float) * (size_t) n);
        for (int p = 0; p < NP; ++p)
        {
            auto& S = st[(size_t) p]; const auto& c = mix.ch[p]; const bool kick = p == kickR || p == kickL; if (used[p]) S.tail = (int) (sr * .1); else if (S.tail > 0) { S.tail -= n; std::memset (buf[p], 0, sizeof (buf[p])); }
            const float g = c.mute || (solo && ! c.solo) || c.vol <= -40 ? 0 : dbg (c.vol + BASEDB[p]), x = c.pan / 100, th = (x <= 0 ? x + 1 : x) * juce::MathConstants<float>::halfPi, co = std::cos (th), si = std::sin (th);
            const float tg[4] = { x <= 0 ? g : co * g, x <= 0 ? co * g : 0, x <= 0 ? 0 : si * g, x <= 0 ? si * g : g }; // LL, RL, LR, RR
            auto sl = [&] (float& v, float t, float def) { if (! ready || v == 99) v = t; else if (std::abs (v - t) > .01f) v += (t - v) * a; else if (v != t) v = t; else return def != 0; return true; };
            const float ol = S.lo, oh = S.hi; sl (S.lo, c.lo, 0); sl (S.hi, c.hi, 0);
            if (S.lo != ol) S.l.set (Biquad::lowShelf, sr, kick ? 75 : 160, S.lo); if (S.hi != oh) S.h.set (Biquad::highShelf, sr, kick ? 3200 : 5000, S.hi);
            float g0[4]; for (int i = 0; i < 4; ++i) { g0[i] = ready ? S.gl[i] : tg[i]; S.gl[i] = g0[i] + (tg[i] - g0[i]) * a; } const float s0 = ready ? S.send : c.rev / 100; S.send = s0 + (c.rev / 100 - s0) * a;
            if (S.tail <= 0) continue;
            float* b[2] = { buf[p][0], buf[p][1] }; S.l.run (b, n); S.h.run (b, n);
            float* const* bus = mix.multi && out[GROUP[p]][0] != nullptr ? out[GROUP[p]] : nullptr; const float busG = .42f * dbg (mix.vol + 5);
            for (int i = 0; i < n; ++i)
            {
                const float f = (i + 1) / (float) n; auto G = [&] (int q) { return g0[q] + (S.gl[q] - g0[q]) * f; };
                const float l = b[0][i] * G (0) + b[1][i] * G (1), r = b[0][i] * G (2) + b[1][i] * G (3), e = s0 + (S.send - s0) * f;
                if (bus) { bus[0][s + i] += l * busG; bus[1][s + i] += r * busG; } else { dry[0][i] += l; dry[1][i] += r; }
                snd[0][i] += l * e; snd[1][i] += r * e;
            }
        }
        float* D[2] = { dry[0], dry[1] }; float* E[2] = { snd[0], snd[1] };
        const float A = mix.comp / 100, thr = -4 - 22 * A, ra = 1 + 5 * A, red = thr - thr / ra; const float t[7] = { mix.rev / 100 * 1.6f, mix.low, mix.mid, mix.high, thr, dbg (red * .6f * .45f), dbg (mix.vol + 5) }; float old[7];
        for (int i = 0; i < 7; ++i) { old[i] = ready ? sm[i] : t[i]; sm[i] = std::abs (t[i] - old[i]) < 1e-3f ? t[i] : old[i] + (t[i] - old[i]) * a; }
        if (! ready || sm[1] != old[1]) lo.set (Biquad::lowShelf, sr, 95, sm[1]); if (! ready || sm[2] != old[2]) mi.set (Biquad::peak, sr, 750, sm[2], .8); if (! ready || sm[3] != old[3]) hi.set (Biquad::highShelf, sr, 6500, sm[3]);
        hp.run (E, n); { juce::dsp::AudioBlock<float> bl (E, 2, (size_t) n); conv->process (juce::dsp::ProcessContextReplacing<float> (bl)); }
        for (int c = 0; c < 2; ++c) for (int i = 0; i < n; ++i) D[c][i] = .42f * (D[c][i] + E[c][i] * (old[0] + (sm[0] - old[0]) * (i + 1) / (float) n));
        lo.run (D, n); mi.run (D, n); hi.run (D, n);
        { const float k = .001f + mix.sat / 100 * 5, w = (1 + k * .18f) / k * 2; juce::dsp::AudioBlock<float> bl (D, 2, (size_t) n); auto up = os->processSamplesUp (bl);
          for (size_t c = 0; c < 2; ++c) { auto* d = up.getChannelPointer (c); for (size_t i = 0; i < up.getNumSamples(); ++i) d[i] = std::tanh (k * juce::jlimit (-1.f, 1.f, d[i] * .5f)) * w; } os->processSamplesDown (bl); }
        cp.thr = sm[4]; cp.ratio = ra; cp.run (D, n);
        for (int c = 0; c < 2; ++c) for (int i = 0; i < n; ++i) { const float f = (i + 1) / (float) n; D[c][i] *= (old[5] + (sm[5] - old[5]) * f) * (old[6] + (sm[6] - old[6]) * f); }
        lim.run (D, n); float peak = 0;
        for (int c = 0; c < 2; ++c) for (int i = 0; i < n; ++i) { float x = D[c][i]; const float q = std::abs (x); if (q >= .85f) x = std::copysign (.85f + .12f * std::tanh ((q - .85f) / .12f), x); peak = juce::jmax (peak, std::abs (x)); out[0][c][s + i] = x; }
        for (auto& k : clicks) for (int i = 0; i < n && k.left > 0; ++i)
        {
            if (k.wait > 0) { --k.wait; continue; } const float x = (float) std::sin (k.ph) * .3f * std::exp (-(float) ((int) (.06 * sr) - k.left) / (float) sr * 128.f); k.ph += juce::MathConstants<double>::twoPi * k.f / sr; --k.left; out[0][0][s + i] += x; out[0][1][s + i] += x;
        }
        ready = true; return peak;
    }
};
