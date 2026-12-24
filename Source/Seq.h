// DTM Drumcomputer, Copyright (C) 2026 menne1977. SPDX-License-Identifier: AGPL-3.0-only
#pragma once
// Muster, Song und Ablauf. Rechnet jeden Schritt aus der Position in Vierteln aus, damit Schleifen und Sprünge in der DAW stimmen.
#include "Engine.h"

struct Pat { int n = 16, b = 4, bars = 1, mN = 4, mD = 4; double s = .25; juce::String name; std::array<std::vector<uint16_t>, NP> t; };
struct Proj
{
    double bpm = 118; float swing = 0, hum = 25; int cur = 0, fillev = 0, trAdd = 2, trBars = 4; double trMax = 180; juce::String fill = "mix"; int fillK = 0;
    bool songmode = false, count = true, click = false, tr = false, sync = true, out = false, keys = true; std::vector<std::pair<int, int>> song; Mix mix; int8_t map[128]; Pat pats[8]; juce::String src[NP];
    struct Bar { double q; int pi, bar, si; }; struct Line { std::vector<Bar> bars; double len = 0; } line[9];

    static std::shared_ptr<const Proj> from (const juce::var& r)
    {
        auto p = std::make_shared<Proj>(); auto num = [] (const juce::var& v, double lo, double hi, double d) { const double x = v.isVoid() ? d : (double) v; return std::isfinite (x) ? juce::jlimit (lo, hi, x) : d; };
        p->bpm = num (r["bpm"], 30, 320, 118); p->swing = (float) num (r["swing"], 0, 100, 0); p->hum = (float) num (r["hum"], 0, 100, 25); p->cur = (int) num (r["cur"], 0, 7, 0); p->fillev = (int) num (r["fillev"], 0, 64, 0);
        p->fillK = juce::jmax (0, juce::StringArray { "mix", "tom", "wirbel", "dbl", "kurz", "drei" }.indexOf (r["filltype"].toString()));
        p->songmode = r["songmode"]; p->count = r["count"]; p->click = r["click"]; auto tr = r["tr"]; p->tr = tr["on"]; p->trAdd = (int) num (tr["add"], 1, 20, 2); p->trBars = (int) num (tr["bars"], 1, 64, 4); p->trMax = num (tr["max"], 40, 320, 180);
        auto pl = r["plug"]; p->sync = pl["sync"].isVoid() || (bool) pl["sync"]; p->out = pl["out"]; p->keys = pl["keys"].isVoid() || (bool) pl["keys"]; p->mix.multi = pl["multi"];
        auto m = r["ma"]; auto M = [&] (const char* k, float lo, float hi, float d) { return (float) num (m[k], lo, hi, d); };
        p->mix.vol = M ("vol", -24, 12, 0); p->mix.rev = M ("rev", 0, 100, 12); p->mix.size = M ("size", 0, 100, 35); p->mix.comp = M ("comp", 0, 100, 35); p->mix.sat = M ("sat", 0, 100, 15); p->mix.low = M ("low", -12, 12, 0); p->mix.mid = M ("mid", -12, 12, 0); p->mix.high = M ("high", -12, 12, 0);
        std::fill (std::begin (p->map), std::end (p->map), (int8_t) -1);
        for (int i = 0; i < NP; ++i)
        {
            auto c = r["ch"][i]; if (c.size() >= 9) p->mix.ch[i] = { (float) num (c[0], -100, 24, 0), (float) num (c[1], -100, 100, 0), (float) num (c[2], -24, 24, 0), (float) num (c[3], 1, 100, 100), (float) num (c[4], -24, 24, 0), (float) num (c[5], -24, 24, 0), (float) num (c[6], 0, 200, 100), (int) c[7] != 0, (int) c[8] != 0 };
            p->src[i] = r["src"][i].toString().retainCharacters ("abcdefghijklmnopqrstuvwxyz0123456789");
        }
        for (int pass = 1; pass >= 0; --pass) for (int i = 0; i < NP; ++i) { auto a = r["notes"][i]; for (int k = pass ? 1 : 0; k < (pass ? a.size() : juce::jmin (1, a.size())); ++k) { const int n = (int) a[k]; if (n >= 0 && n < 128) p->map[n] = (int8_t) i; } }
        for (int i = 0; i < NP; ++i) { auto a = r["notes"][i]; if (a.size() == 1 && (int) a[0] >= 0 && (int) a[0] < 128) p->map[(int) a[0]] = (int8_t) i; }
        for (int i = 0; i < 8; ++i)
        {
            auto q = r["pats"][i]; auto& P = p->pats[i]; if (! q.isObject()) continue; P.n = (int) num (q["n"], 1, 64, 16); P.b = (int) num (q["b"], 1, 32, 4); P.bars = (int) num (q["bars"], 1, 4, 1); P.s = num (q["s"], .03125, 1, .25);
            if (q["m"].size() == 2) { P.mN = (int) num (q["m"][0], 1, 32, 4); P.mD = (int) num (q["m"][1], 1, 32, 4); } P.name = q["name"].toString();
            if (auto* t = q["t"].getArray()) for (auto& e : *t) { const int id = (int) e[0]; if (id < 0 || id >= NP) continue; auto a = e[1]; auto& v = P.t[(size_t) id]; v.assign ((size_t) (P.n * P.bars), 0); for (int k = 0; k < juce::jmin (a.size(), (int) v.size()); ++k) v[(size_t) k] = (uint16_t) juce::jlimit (0, 511, (int) a[k]); }
        }
        if (auto* s = r["song"].getArray()) for (auto& e : *s) if (p->song.size() < 99) p->song.push_back ({ juce::jlimit (0, 7, (int) e[0]), juce::jlimit (1, 64, (int) e[1]) });
        auto add = [&] (Line& l, int pi, int si) { auto& P = p->pats[pi]; for (int b = 0; b < P.bars; ++b) { l.bars.push_back ({ l.len, pi, b, si }); l.len += P.n * P.s; } };
        for (int i = 0; i < 8; ++i) add (p->line[i], i, -1);
        for (size_t i = 0; i < p->song.size(); ++i) for (int k = 0; k < p->song[i].second; ++k) add (p->line[8], p->song[i].first, (int) i);
        return p;
    }
    int lineOf (int forced) const { return forced >= 0 ? forced : songmode && ! song.empty() ? 8 : cur; }
};
using ProjP = std::shared_ptr<const Proj>;

struct Where { juce::int64 count; double q; const Proj::Bar* bar; }; // q = Beginn des Takts
inline Where locate (const Proj::Line& l, double q)
{
    const double k = std::floor (q / l.len + 1e-9), r = juce::jmax (0.0, q - k * l.len) + 1e-7;
    auto it = std::upper_bound (l.bars.begin(), l.bars.end(), r, [] (double x, const Proj::Bar& b) { return x < b.q; }); --it;
    return { (juce::int64) k * (juce::int64) l.bars.size() + (it - l.bars.begin()), k * l.len + it->q, &*it };
}

class Seq
{
public:
    int seed = 1; bool fillNow = false;
    void reset() { manual = -1; fillNow = false; plans[0].count = plans[1].count = -1; }
    struct Hit { double q; float sec; int p; float v; };          // Position in Vierteln + feste Verschiebung in Sekunden
    struct Click { double q; bool first; };

    template <class H, class C> void run (const Proj& P, const Proj::Line& l, double a, double b, float hum, H&& hit, C&& click)
    {
        if (l.len <= 0) return; double q = juce::jmax (0.0, a);
        while (q < b - 1e-9)
        {
            const auto w = locate (l, q); const auto& pt = P.pats[w.bar->pi]; int i = juce::jmax (0, (int) std::ceil ((q - w.q) / pt.s - 1e-6));
            for (; i < pt.n; ++i) { const double t = w.q + i * pt.s; if (t >= b - 1e-9) return; step (P, pt, w, i, t, hum, hit, click); }
            q = w.q + pt.n * pt.s;
        }
    }
private:
    struct Fill { juce::int64 count = -1; int st = 999; struct N { int p; float v; } h[64][3]; int c[64]; } plans[2]; juce::int64 manual = -1; juce::Random rnd;
    bool hasPlan (const Proj& P, juce::int64 c) const { return c >= 0 && ((P.fillev > 0 && (c + 1) % P.fillev == 0) || c == manual); }
    const Fill& plan (const Proj& P, const Pat& p, juce::int64 count)
    {
        auto& f = plans[count & 1]; if (f.count == count && cachedN[count & 1] == p.n && cachedK[count & 1] == P.fillK) return f;
        cachedN[count & 1] = p.n; cachedK[count & 1] = P.fillK; f.count = count; std::fill (std::begin (f.c), std::end (f.c), 0);
        juce::Random r (seed * 7919 + count); for (int i = 0; i < 3; ++i) r.nextInt(); int ty = P.fillK; if (ty == 0) { const int m[] = { 1, 2, 3, 4, 5, 1 }; ty = m[r.nextInt (6)]; }
        const int q = p.s == .125 ? 2 : 1, bt = juce::jmax (1, p.b / q), n = p.n / q, len = ty == 4 ? juce::jmin (n, bt) : juce::jmin (n, bt * 2), st = n - len; f.st = st * q;
        auto add = [&] (int i, int id, float v) { auto& c = f.c[i * q]; if (c < 3) f.h[i * q][c++] = { id, v }; };
        for (int j = 0; j < len; ++j)
        {
            const int i = st + j; const bool beat = j % bt == 0; const float x = (float) j / len, v = beat ? 122.f : 98.f; const int k = (int) (x * 4);
            if (ty == 1 || ty == 4) { const int o[] = { snare, tom1, tom2, tom4 }; add (i, o[k], v); if (beat) add (i, kickR, 105); }
            if (ty == 2) { add (i, snare, std::floor (50 + x * 75)); if (beat) add (i, kickR, 105); }
            if (ty == 3) { const int o[] = { snare, tom1, tom3, tom4 }; add (i, j % 2 ? kickL : kickR, 104); if (j % 2 == 0) add (i, o[k], 118); }
            if (ty == 5) { const int m = j % 3, o[] = { tom1, tom2, tom4 }; add (i, m == 0 ? o[(j / 3) % 3] : m == 1 ? kickR : kickL, m ? 100.f : 120.f); }
        }
        return f;
    }
    int cachedN[2] { -1, -1 }, cachedK[2] { -1, -1 };
    template <class H, class C> void step (const Proj& P, const Pat& p, const Where& w, int i, double t, float hum, H& hit, C& click)
    {
        if (fillNow) { if (hasPlan (P, w.count)) fillNow = false; else if (i <= plan (P, p, w.count).st) { manual = w.count; fillNow = false; } }
        const int q = p.s == .125 ? 2 : 1, sub = i / q, abs = w.bar->bar * p.n + i; const double off = p.s < .3 && sub % 2 ? P.swing / 100.0 * .66 * .25 : 0;
        const bool cr = hasPlan (P, w.count - 1) && i == 0; bool cym = false, kick = false;
        auto strike = [&] (int id, float v0, int r)
        {
            cym |= id <= china; kick |= id == kickR || id == kickL;
            const float j = hum > 0 ? (rnd.nextFloat() - .5f) * hum / 100 * .016f : 0, k = hum > 0 ? 1 + (rnd.nextFloat() - .5f) * hum / 100 * .3f : 1, v = juce::jlimit (1.f, 127.f, v0 * k);
            if (r == 3) { hit (Hit { t + off, j - .028f, id, v * .45f }); hit (Hit { t + off, j, id, v }); }
            else for (int n = 0; n <= r; ++n) hit (Hit { t + off + n * p.s / (r + 1), j, id, n ? v * .82f : v });
        };
        const Fill* f = hasPlan (P, w.count) ? &plan (P, p, w.count) : nullptr;
        if (f && i >= f->st) for (int k = 0; k < f->c[i]; ++k) strike (f->h[i][k].p, f->h[i][k].v, 0);
        else for (int id = 0; id < NP; ++id) { auto& a = p.t[(size_t) id]; const int v = abs < (int) a.size() ? a[(size_t) abs] : 0; if (v && ! (cr && id >= ride && id <= hhp)) strike (id, (float) (v % 128), v >> 7); }
        if (cr) { if (! cym) strike (crashL, 118, 0); if (! kick) strike (kickR, 118, 0); }
        if (i % p.b == 0) click (Click { t, i == 0 });
    }
};
