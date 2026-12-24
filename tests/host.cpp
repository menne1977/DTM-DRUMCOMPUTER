// DTM Drumcomputer, Copyright (C) 2026 menne1977. SPDX-License-Identifier: AGPL-3.0-only
// Kleiner Test-Host: lädt das fertige VST3 wie eine DAW und prüft es. Nur für die Entwicklung.
#include <juce_audio_processors/juce_audio_processors.h>
#include <juce_audio_formats/juce_audio_formats.h>
#include <juce_gui_extra/juce_gui_extra.h>
#include <iostream>
using namespace juce;
struct Head : AudioPlayHead { double ppq = 0, bpm = 120; bool on = true; Optional<PositionInfo> getPosition() const override { PositionInfo i; i.setPpqPosition (ppq); i.setBpm (bpm); i.setIsPlaying (on); i.setTimeSignature (TimeSignature { 4, 4 }); return i; } };
static void spin (int ms) { MessageManager::getInstance()->runDispatchLoopUntil (ms); }
static std::unique_ptr<AudioPluginInstance> load (const String& path, double sr, int bs)
{
    AudioPluginFormatManager fm; fm.addFormat (std::make_unique<VST3PluginFormat>()); OwnedArray<PluginDescription> d; VST3PluginFormat f; f.findAllTypesForFile (d, path); if (d.isEmpty()) { std::cout << "kein Plugin gefunden\n"; return {}; }
    String err; auto p = fm.createPluginInstance (*d[0], sr, bs, err); if (! p) std::cout << err << "\n"; else std::cout << d[0]->name << " | " << d[0]->category << " | Instrument " << d[0]->isInstrument << " | " << p->getTotalNumOutputChannels() << " Kanaele\n"; return p;
}
static void save (const AudioBuffer<float>& b, double sr, const File& f) { f.deleteFile(); std::unique_ptr<OutputStream> o = f.createOutputStream(); auto w = WavAudioFormat().createWriterFor (o, AudioFormatWriterOptions{}.withSampleRate (sr).withNumChannels (b.getNumChannels()).withBitsPerSample (24)); w->writeFromAudioSampleBuffer (b, 0, b.getNumSamples()); }
static void state (AudioPluginInstance& p, const String& file) // Zustand in das VST3 legen: vorhandenen Zustand lesen, Projekt ersetzen
{
    MemoryBlock m; p.getStateInformation (m); auto x = AudioProcessor::getXmlFromBinary (m.getData(), (int) m.getSize()); MemoryBlock in; auto* c = x->getChildByName ("IComponent"); in.fromBase64Encoding (c->getAllSubText());
    auto s = in.toString(); const int a = s.indexOf ("{"); auto v = JSON::parse (String::fromUTF8 ((const char*) in.getData() + a, (int) in.getSize() - a).upToLastOccurrenceOf ("}", true, false)); if (! v.isObject()) { std::cout << "Zustand nicht lesbar\n"; return; }
    v.getDynamicObject()->setProperty ("p", JSON::parse (File (file).loadFileAsString())); auto t = JSON::toString (v, true); MemoryBlock out; out.append (in.getData(), (size_t) a); out.append (t.toRawUTF8(), t.getNumBytesAsUTF8()); c->deleteAllTextElements(); c->addTextElement (out.toBase64Encoding()); MemoryBlock r; AudioProcessor::copyXmlToBinary (*x, r); p.setStateInformation (r.getData(), (int) r.getSize());
}
int main (int argc, char** argv)
{
    ScopedJuceInitialiser_GUI init; StringArray a (argv + 1, argc - 1); const String mode = a[1];
    if (mode == "render") // host plugin render <payload.json> <out.wav> <quarters> [block] [multi] [startppq] [sr]
    {
        const double sr = a.size() > 8 ? a[8].getDoubleValue() : 48000; const int bs = a.size() > 5 ? a[5].getIntValue() : 480; auto p = load (a[0], sr, bs); if (! p) return 1; const bool multi = a[6] == "1";
        if (multi) { for (int i = 1; i < p->getBusCount (false); ++i) p->getBus (false, i)->enable (true); }
        Head h; auto pay = JSON::parse (File (a[2]).loadFileAsString()); h.bpm = pay["r"]["bpm"]; h.ppq = a[7].getDoubleValue(); h.on = false; p->setPlayHead (&h); p->setRateAndBufferSizeDetails (sr, bs); p->prepareToPlay (sr, bs); state (*p, a[2]); spin (2500);
        AudioBuffer<float> b (jmax (2, p->getTotalNumOutputChannels()), bs); MidiBuffer m; for (int i = 0; i < 300; ++i) { b.clear(); m.clear(); p->processBlock (b, m); if (i % 100 == 0) spin (50); }
        const int n = (int) (a[4].getDoubleValue() * 60 / h.bpm * sr); AudioBuffer<float> o (b.getNumChannels(), n); o.clear(); h.on = true; int notes = 0; double worst = 0;
        for (int i = 0; i + bs <= n; i += bs) { b.clear(); m.clear(); const auto t0 = Time::getMillisecondCounterHiRes(); p->processBlock (b, m); worst = jmax (worst, Time::getMillisecondCounterHiRes() - t0); for (auto e : m) notes += e.getMessage().isNoteOn(); for (int c = 0; c < o.getNumChannels(); ++c) o.copyFrom (c, i, b, c, 0, bs); h.ppq += bs / sr * h.bpm / 60; }
        save (o, sr, File (a[3])); std::cout << "Latenz " << p->getLatencySamples() << " | laengster Block " << worst << " ms von " << bs / sr * 1000 << " | MIDI raus " << notes << "\n"; p->releaseResources(); return 0;
    }
    if (mode == "gui") // offenes Fenster, Klang läuft in einem Timer-Thread
    {
        auto p = load (a[0], 48000, 480); if (! p) return 1; Head h; h.on = false; p->setPlayHead (&h); p->prepareToPlay (48000, 480); auto ed = std::unique_ptr<AudioProcessorEditor> (p->createEditorIfNeeded()); ed->setTopLeftPosition (0, 0); ed->addToDesktop (0); ed->setVisible (true); std::atomic<bool> stop { false }; std::atomic<float> pk { 0 };
        std::thread t ([&] { AudioBuffer<float> b (p->getTotalNumOutputChannels(), 480); MidiBuffer m; auto next = std::chrono::steady_clock::now(); int i = 0; File cmd ("/tmp/hostcmd"); while (! stop) { if (++i % 50 == 0 && cmd.exists()) { auto s = cmd.loadFileAsString().trim(); cmd.deleteFile(); if (s == "play") { h.ppq = 0; h.on = true; } if (s == "stop") h.on = false; if (s.startsWith ("note")) m.addEvent (MidiMessage::noteOn (10, s.fromFirstOccurrenceOf (" ", false, false).getIntValue(), (uint8) 110), 0); } p->processBlock (b, m); m.clear(); pk = jmax (pk.load(), b.getMagnitude (0, 480)); if (h.on) h.ppq += .01 * h.bpm / 60; next += std::chrono::milliseconds (10); std::this_thread::sleep_until (next); } });
        spin (a[2].getIntValue() * 1000); stop = true; t.join(); std::cout << "Spitze " << pk.load() << "\n"; ed = nullptr; spin (200); p->releaseResources(); return 0;
    }
    return 1;
}
