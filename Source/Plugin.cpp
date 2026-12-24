// DTM Drumcomputer, Copyright (C) 2026 menne1977. SPDX-License-Identifier: AGPL-3.0-only
#include "Plugin.h"
#include "BinaryData.h"

void Loader::run()
{
    while (! threadShouldExit())
    {
        juce::String w[NP]; int todo[NP], k = 0; { const juce::ScopedLock l (cs); for (int i = 0; i < NP; ++i) { w[i] = need[i]; if (need[i] != have[i]) todo[k++] = i; } if (k == 0) { busy = false; n = of.load(); } }
        if (k == 0) { wait (-1); continue; }
        of = k; n = 0; int miss = 0;
        for (int j = 0; j < k && ! threadShouldExit(); ++j)
        {
            const int i = todo[j]; { const juce::ScopedLock l (cs); if (need[i] != w[i]) break; }
            SetP s = w[i].isEmpty() ? nullptr : Library::load (w[i], i); if (s == nullptr && w[i].isNotEmpty()) ++miss; owner.setSample (i, s); { const juce::ScopedLock l (cs); have[i] = w[i]; } n = j + 1;
        }
        bad = miss;
    }
}

DrumProcessor::DrumProcessor()
    : AudioProcessor ([] { BusesProperties b; b = b.withOutput ("Mix", juce::AudioChannelSet::stereo(), true); for (auto* n : { "Kick", "Snare", "Hi-Hat", "Toms", "Becken", "Ride", "Percussion" }) b = b.withOutput (n, juce::AudioChannelSet::stereo(), false); return b; }()), loader (*this)
{
    addParameter (parPat = new juce::AudioParameterChoice ({ "muster", 1 }, "Muster", { "wie im Fenster", "A", "B", "C", "D", "E", "F", "G", "H" }, 0));
    addParameter (parVol = new juce::AudioParameterFloat ({ "laut", 1 }, "Lautstaerke dB", juce::NormalisableRange<float> (-40, 6, .1f), 0));
    pend.reserve (8192); evs.reserve (8192); offs.reserve (256); seq.seed = 1 + (juce::Random::getSystemRandom().nextInt (9999)); midiOut.ensureSize (8192);
    setPayload (juce::JSON::parse (juce::String::fromUTF8 (BinaryData::default_json, BinaryData::default_jsonSize)), false); startTimerHz (10);
}
DrumProcessor::~DrumProcessor() { stopTimer(); loader.stop(); while (renders > 0) juce::Thread::sleep (10); }

void DrumProcessor::use (ProjP p, const juce::var&) { { const juce::ScopedLock l (graveLock); grave.push_back (p); } const juce::SpinLock::ScopedLockType l (swap); proj.swap (p); }
void DrumProcessor::setSample (int i, SetP s) { if (s) { const juce::ScopedLock l (graveLock); grave.push_back (s); } const juce::SpinLock::ScopedLockType l (swap); sets[(size_t) i].swap (s); }
void DrumProcessor::setPayload (const juce::var& v, bool fromUi)
{
    if (! v["r"].isObject()) return; auto p = Proj::from (v["r"]); { const juce::ScopedLock l (stateLock); stateJson = v["json"].toString(); payload = v; }
    loader.want (p->src); { const juce::ScopedLock l (irLock); eng.setSize (p->mix.size); } use (p, v); if (! fromUi && onState) onState();
}
void DrumProcessor::timerCallback() { const juce::ScopedLock l (graveLock); grave.erase (std::remove_if (grave.begin(), grave.end(), [] (auto& x) { return x.use_count() == 1; }), grave.end()); }

void DrumProcessor::getStateInformation (juce::MemoryBlock& mb)
{
    auto* o = new juce::DynamicObject(); juce::var v (o); { const juce::ScopedLock l (stateLock); o->setProperty ("p", payload); } o->setProperty ("muster", parPat->getIndex()); o->setProperty ("laut", parVol->get()); o->setProperty ("w", edW); o->setProperty ("h", edH);
    const auto s = juce::JSON::toString (v, true); mb.replaceAll (s.toRawUTF8(), s.getNumBytesAsUTF8());
}
void DrumProcessor::setStateInformation (const void* d, int n)
{
    const auto v = juce::JSON::parse (juce::String::fromUTF8 ((const char*) d, n)); if (! v.isObject()) return;
    *parPat = juce::jlimit (0, 8, (int) v["muster"]); *parVol = (float) (double) v["laut"]; if ((int) v["w"] > 300) { edW = v["w"]; edH = v["h"]; }
    if (juce::MessageManager::existsAndIsCurrentThread()) setPayload (v["p"], false); else { const auto p = v["p"]; setPayload (p, true); juce::MessageManager::callAsync ([f = onState] { if (f) f(); }); }
}
bool DrumProcessor::isBusesLayoutSupported (const BusesLayout& l) const { if (l.getMainOutputChannelSet() != juce::AudioChannelSet::stereo()) return false; for (auto& b : l.outputBuses) if (! b.isDisabled() && b != juce::AudioChannelSet::stereo()) return false; return true; }

void DrumProcessor::prepareToPlay (double s, int)
{
    sr = s; if (auto p = project()) eng.mix = p->mix; { const juce::ScopedLock l (irLock); eng.prepare (s); } setLatencySamples (eng.latency()); pend.clear(); offs.clear(); wasRun = false; expect = -1e9;
}

void DrumProcessor::processBlock (juce::AudioBuffer<float>& buf, juce::MidiBuffer& midi)
{
    juce::ScopedNoDenormals nd; const int n = buf.getNumSamples(); { const juce::SpinLock::ScopedTryLockType l (swap); if (l.isLocked()) { now = proj; eng.sets = sets; } }
    if (now == nullptr || n == 0) { buf.clear(); return; } const Proj& P = *now; eng.mix = P.mix; eng.mix.vol = P.mix.vol + parVol->get(); evs.clear(); midiOut.clear();
    if (clearPreview.exchange (false)) pend.erase (std::remove_if (pend.begin(), pend.end(), [] (auto& e) { return e.kind == 1; }), pend.end());
    auto put = [&] (juce::int64 at, int p, float v, int kind) { if (pend.size() < pend.capacity()) pend.push_back ({ at, p, v, kind }); };
    // ---- Muster per Automation oder Taste
    if (P.cur != lastCur) { lastCur = P.cur; forced = -1; }
    // ---- MIDI herein
    struct Pad { int p; float v; int off, note; }; Pad pads[128]; int np = 0;
    for (const auto md : midi)
    {
        const auto m = md.getMessage(); if (! m.isNoteOn()) continue; const int k = m.getNoteNumber();
        if (P.keys && k >= 12 && k < 20) { forced = k - 12; curReq = forced; continue; }
        if (np < 128) pads[np++] = { P.map[k], (float) m.getVelocity(), juce::jlimit (0, n - 1, md.samplePosition), k };
    }
    in.pull ([&] (const Live& l) { if (l.kind == 1) put (clock + (juce::int64) (l.sec * sr), l.p, l.v, 1); else if (np < 128) pads[np++] = { l.p, l.v, 0, -1 }; });
    // ---- Zeit
    double hq = 0, hb = 0; bool host = false; if (P.sync) if (auto* ph = getPlayHead()) if (auto pos = ph->getPosition()) { host = pos->getIsPlaying() && pos->getPpqPosition().hasValue(); if (host) { hq = *pos->getPpqPosition(); hb = pos->getBpm().orFallback (P.bpm); if (! (hb > 1)) hb = P.bpm; } }
    if (host) playReq = false; const bool intern = ! host && playReq.load(), run = host || intern; const int par = parPat->getIndex(), line = P.lineOf (par > 0 ? par - 1 : forced); const auto& L = P.line[line];
    if (P.bpm != lastBpm) { lastBpm = P.bpm; ibpm = P.bpm; }
    if (intern && ! wasInt) { ibpm = P.bpm; const auto& f = P.pats[L.bars.front().pi]; iq = P.count ? -f.n * f.s : -.02; lastCount = -1; }
    const double bpm = host ? hb : intern ? ibpm : P.bpm, spq = 60 / bpm * sr;
    auto dropSeq = [&] { pend.erase (std::remove_if (pend.begin(), pend.end(), [] (auto& e) { return e.kind == 0; }), pend.end()); };
    if (run)
    {
        const double q = host ? hq : iq, e = q + n / spq, look = .036 * sr / spq; double a; if (! wasRun || std::abs (q - expect) > .002 || intern != wasInt) { dropSeq(); seq.reset(); a = q; if (host && q < .002) a = q - 1e-6; } else a = juce::jmax (ended, q); if (wasRun && line != lastLine) { dropSeq(); a = q + 1e-6; } lastLine = line;
        if (fillReq.exchange (false)) seq.fillNow = true;
        if (intern && iq < 0 && P.count) { const auto& f = P.pats[L.bars.front().pi]; for (int i = 0; i < f.n; i += f.b) { const double t = -f.n * f.s + i * f.s; if (t >= q - 1e-9 && t < e - 1e-9) eng.click (i == 0, (int) ((t - q) * spq)); } }
        ended = e + look;
        seq.run (P, L, a, ended, P.hum, [&] (const Seq::Hit& h) { put (juce::jmax (clock, clock + (juce::int64) ((h.q - q) * spq + h.sec * sr)), h.p, h.v, 0); }, [] (const Seq::Click&) {});
        if (P.click) { const auto w = locate (L, juce::jmax (0.0, q)); const auto& p = P.pats[w.bar->pi]; for (int k = 0; k < 2; ++k) { const auto w2 = k ? locate (L, w.q + p.n * p.s + 1e-6) : w; const auto& p2 = P.pats[w2.bar->pi]; for (int i = 0; i < p2.n; i += p2.b) { const double t = w2.q + i * p2.s; if (t >= q - 1e-9 && t < e - 1e-9) eng.click (i == 0, juce::jmax (0, (int) ((t - q) * spq))); } } }
        expect = e; const auto w = locate (L, juce::jmax (0.0, e)); const auto& p = P.pats[w.bar->pi]; pPi = w.bar->pi; pBar = w.bar->bar; pSi = w.bar->si; pAbs = e < 0 ? -1 : w.bar->bar * p.n + juce::jlimit (0, p.n - 1, (int) ((e - w.q) / p.s));
        if (intern) { iq = e; if (e >= 0 && w.count != lastCount) { if (lastCount >= 0 && P.tr && w.count % P.trBars == 0 && ibpm < P.trMax) ibpm = juce::jmin (P.trMax, ibpm + P.trAdd); lastCount = w.count; } }
    }
    else if (wasRun) { dropSeq(); eng.hush (wasInt ? .05f : .15f); }
    wasRun = run; wasInt = intern; playing = run; hostRuns = host; bpmNow = bpm;
    // ---- gespielte Schläge: nächster Schritt für die Aufnahme
    for (int i = 0; i < np; ++i)
    {
        int abs = -1, pi = -1; if (run && expect > 0) { const double q = expect - (n - pads[i].off) / spq; const auto w0 = locate (L, juce::jmax (0.0, q)); const auto w = locate (L, juce::jmax (0.0, q) + P.pats[w0.bar->pi].s * .5); const auto& p = P.pats[w.bar->pi]; pi = w.bar->pi; abs = w.bar->bar * p.n + juce::jlimit (0, p.n - 1, (int) ((q - w.q) / p.s + .5)); }
        if (pads[i].p >= 0) evs.push_back ({ pads[i].off, pads[i].p, pads[i].v }); outq.push ({ pads[i].p, abs, pi, pads[i].v, true, pads[i].note });
    }
    for (size_t i = 0; i < pend.size();) { auto& e = pend[i]; if (e.at < clock + n) { evs.push_back ({ (int) std::max<juce::int64> (0, e.at - clock), e.p, e.v }); outq.push ({ e.p, -1, -1, e.v, false, -1 }); if (P.out && e.kind == 0) { const int o = evs.back().off; midiOut.addEvent (juce::MidiMessage::noteOn (10, NOTE[e.p], (juce::uint8) juce::jlimit (1, 127, juce::roundToInt (e.v))), o); if (offs.size() < offs.capacity()) { auto m = juce::MidiMessage::noteOff (10, NOTE[e.p]); m.setTimeStamp ((double) (clock + o) + .05 * sr); offs.push_back (m); } } e = pend.back(); pend.pop_back(); } else ++i; }
    for (size_t i = 0; i < offs.size();) { if (offs[i].getTimeStamp() < (double) (clock + n)) { midiOut.addEvent (offs[i], juce::jlimit (0, n - 1, (int) (offs[i].getTimeStamp() - (double) clock))); offs[i] = offs.back(); offs.pop_back(); } else ++i; }
    std::sort (evs.begin(), evs.end(), [] (auto& a, auto& b) { return a.off < b.off; });
    float* out[NBUS][2] = {}; for (int b = 0; b < juce::jmin (NBUS, getBusCount (false)); ++b) if (auto* bus = getBus (false, b)) if (bus->isEnabled()) { const int c = getChannelIndexInProcessBlockBuffer (false, b, 0); if (c + 1 < buf.getNumChannels()) { out[b][0] = buf.getWritePointer (c); out[b][1] = buf.getWritePointer (c + 1); } }
    buf.clear(); if (out[0][0] != nullptr) eng.process (out, n, evs); level = eng.level.load(); clock += n; midi.swapWith (midiOut);
}

// ---------------------------------------------------------------- Export
static double lengthOf (const Proj& P, int loops) { const auto& l = P.line[P.lineOf (-1)]; return P.songmode && ! P.song.empty() ? l.len : l.len * loops; }
bool DrumProcessor::renderWav (const juce::File& f, int loops, int only)
{
    const auto p = project(); if (p == nullptr) return false; const double R = 48000, spq = 60 / p->bpm * R, len = lengthOf (*p, loops); const int B = 512; auto e = std::make_unique<Engine>(); e->mix = p->mix; e->mix.multi = false; e->sets = samples(); e->prepare (R);
    std::vector<Ev> ev; Seq s; s.seed = seq.seed; s.run (*p, p->line[p->lineOf (-1)], -1e-6, len, p->hum, [&] (const Seq::Hit& h) { if (only < 0 || h.p == only) ev.push_back ({ juce::jmax (0, (int) (h.q * spq + h.sec * R)), h.p, h.v }); }, [] (const Seq::Click&) {});
    std::sort (ev.begin(), ev.end(), [] (auto& a, auto& b) { return a.off < b.off; }); juce::AudioBuffer<float> b (2, B); float* out[NBUS][2] = {}; out[0][0] = b.getWritePointer (0); out[0][1] = b.getWritePointer (1); const std::vector<Ev> none;
    for (int i = 0; i < 1000; ++i) { e->process (out, B, none); if (e->irReady() && i > 60) break; juce::Thread::sleep (2); }   // Hall fertig laden lassen
    f.deleteFile(); std::unique_ptr<juce::OutputStream> os = f.createOutputStream(); if (os == nullptr) return false; juce::WavAudioFormat wf;
    auto w = wf.createWriterFor (os, juce::AudioFormatWriterOptions{}.withSampleRate (R).withNumChannels (2).withBitsPerSample (24)); if (w == nullptr) return false;
    int skip = e->latency(); const juce::int64 total = (juce::int64) (len * spq + 2.5 * R); size_t k = 0; std::vector<Ev> now2;
    for (juce::int64 at = 0, done = 0; done < total; at += B) { now2.clear(); while (k < ev.size() && ev[k].off < at + B) { now2.push_back ({ (int) (ev[k].off - at), ev[k].p, ev[k].v }); ++k; } e->process (out, B, now2); const int s0 = juce::jmin (skip, B); skip -= s0; const int c = (int) std::min<juce::int64> (B - s0, total - done); if (c > 0) { const float* ch[2] = { out[0][0] + s0, out[0][1] + s0 }; w->writeFromFloatArrays (ch, 2, c); } done += B - s0; }
    return true;
}
juce::File makeMidi (const Proj& P, const juce::File& dir)
{
    const auto& L = P.line[P.lineOf (-1)]; const auto& p0 = P.pats[L.bars.front().pi]; juce::MidiMessageSequence t; t.addEvent (juce::MidiMessage::tempoMetaEvent ((int) std::round (6e7 / P.bpm))); t.addEvent (juce::MidiMessage::timeSignatureMetaEvent (p0.mN, p0.mD)); Seq s;
    s.run (P, L, -1e-6, L.len, 0, [&] (const Seq::Hit& h) { const double a = juce::jmax (0.0, h.q * 480 + h.sec * P.bpm / 60 * 480); t.addEvent (juce::MidiMessage::noteOn (10, NOTE[h.p], (juce::uint8) juce::jlimit (1, 127, juce::roundToInt (h.v))), std::round (a)); t.addEvent (juce::MidiMessage::noteOff (10, NOTE[h.p]), std::round (a) + 40); }, [] (const Seq::Click&) {});
    t.addEvent (juce::MidiMessage::endOfTrack(), L.len * 480); t.sort(); t.updateMatchedPairs(); juce::MidiFile f; f.setTicksPerQuarterNote (480); f.addTrack (t); dir.createDirectory(); auto name = juce::File::createLegalFileName (p0.name.isEmpty() ? "Drums" : p0.name); auto file = dir.getChildFile (name + " " + juce::String (juce::roundToInt (P.bpm)) + "BPM.mid"); file.deleteFile(); juce::FileOutputStream o (file); f.writeTo (o); return file;
}
juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter() { return new DrumProcessor(); }
