// DTM Drumcomputer, Copyright (C) 2026 menne1977. SPDX-License-Identifier: AGPL-3.0-only
#pragma once
#include "Seq.h"
#include <juce_audio_processors/juce_audio_processors.h>

class DrumProcessor;
juce::File makeMidi (const Proj&, const juce::File& dir);

// Lädt Samples im Hintergrund
class Loader : private juce::Thread
{
public:
    explicit Loader (DrumProcessor& o) : juce::Thread ("DTM Samples"), owner (o) { startThread(); }
    ~Loader() override { stop(); }
    void stop() { signalThreadShouldExit(); notify(); stopThread (15000); }
    void want (const juce::String (&s)[NP]) { { const juce::ScopedLock l (cs); bool same = true; for (int i = 0; i < NP; ++i) { same &= s[i] == need[i]; need[i] = s[i]; } if (same) return; busy = true; } notify(); }
    void drop (const juce::String& k) { { const juce::ScopedLock l (cs); for (auto& h : have) if (h == k) h = "?"; busy = true; } notify(); }
    std::atomic<bool> busy { false }; std::atomic<int> n { 0 }, of { 0 }, bad { 0 };
private:
    void run() override; DrumProcessor& owner; juce::CriticalSection cs; juce::String need[NP], have[NP];
};

struct Live { double sec; int p; float v; int kind; };                  // Oberfläche -> Klang (kind 1 = Vorhören)
struct Shown { int p, abs, pi; float v; bool live; int note; };         // Klang -> Oberfläche
template <class T, int N> struct Fifo
{
    juce::AbstractFifo f { N }; std::array<T, N> d {};
    bool push (const T& x) { const auto s = f.write (1); if (s.blockSize1 + s.blockSize2 == 0) return false; d[(size_t) (s.blockSize1 ? s.startIndex1 : s.startIndex2)] = x; return true; }
    template <class F> void pull (F&& g) { const auto s = f.read (f.getNumReady()); for (int i = 0; i < s.blockSize1; ++i) g (d[(size_t) (s.startIndex1 + i)]); for (int i = 0; i < s.blockSize2; ++i) g (d[(size_t) (s.startIndex2 + i)]); }
};

class DrumProcessor : public juce::AudioProcessor, private juce::Timer
{
public:
    DrumProcessor(); ~DrumProcessor() override;
    void prepareToPlay (double, int) override; void releaseResources() override {}
    bool isBusesLayoutSupported (const BusesLayout&) const override; void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    juce::AudioProcessorEditor* createEditor() override; bool hasEditor() const override { return true; }
    const juce::String getName() const override { return "DTM Drumcomputer"; } bool acceptsMidi() const override { return true; } bool producesMidi() const override { return true; }
    double getTailLengthSeconds() const override { return 6; } int getNumPrograms() override { return 1; } int getCurrentProgram() override { return 0; } void setCurrentProgram (int) override {} const juce::String getProgramName (int) override { return {}; } void changeProgramName (int, const juce::String&) override {}
    void getStateInformation (juce::MemoryBlock&) override; void setStateInformation (const void*, int) override;

    void setPayload (const juce::var&, bool fromUi);                    // nur Message-Thread
    juce::String json() const { const juce::ScopedLock l (stateLock); return stateJson; }
    ProjP project() const { const juce::SpinLock::ScopedLockType l (swap); return proj; }
    std::array<SetP, NP> samples() const { const juce::SpinLock::ScopedLockType l (swap); return sets; }
    void setSample (int p, SetP s);
    bool renderWav (const juce::File&, int loops, int only);            // Hintergrund oder Message-Thread
    Loader loader;
    Fifo<Live, 4096> in; Fifo<Shown, 1024> outq; std::atomic<bool> playReq { false }, fillReq { false }, clearPreview { false }, playing { false }, hostRuns { false };
    std::atomic<int> curReq { -1 }; std::atomic<float> level { 0 }; std::atomic<double> bpmNow { 0 }; std::atomic<int> pPi { 0 }, pBar { 0 }, pAbs { 0 }, pSi { -1 };
    std::atomic<int> renders { 0 }; std::function<void()> onState; int edW = 1180, edH = 860;
private:
    void timerCallback() override; void use (ProjP, const juce::var& payload);
    struct PE { juce::int64 at; int p; float v; int kind; };
    mutable juce::SpinLock swap; ProjP proj, now; std::array<SetP, NP> sets; mutable juce::CriticalSection stateLock; juce::String stateJson; juce::var payload; std::vector<std::shared_ptr<const void>> grave; juce::CriticalSection graveLock, irLock;
    juce::AudioParameterChoice* parPat; juce::AudioParameterFloat* parVol; Engine eng; Seq seq; std::vector<PE> pend; std::vector<Ev> evs; juce::MidiBuffer midiOut; juce::int64 clock = 0; double sr = 48000, expect = -1e9, ended = 0, iq = 0, ibpm = 0, lastBpm = 0; bool wasRun = false, wasInt = false; int lastLine = -1; juce::int64 lastCount = -1; int forced = -1, lastCur = -1; std::atomic<int> forceClear { 0 }; std::vector<juce::MidiMessage> offs;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (DrumProcessor)
};
