// DTM Drumcomputer, Copyright (C) 2026 menne1977. SPDX-License-Identifier: AGPL-3.0-only
#include "Plugin.h"
#include <juce_audio_utils/juce_audio_utils.h>
#include <juce_gui_extra/juce_gui_extra.h>
#include "BinaryData.h"
#include <iostream>

using juce::var; using juce::String; using juce::File;
static var obj (std::initializer_list<std::pair<const char*, var>> l) { auto* o = new juce::DynamicObject(); for (auto& [k, v] : l) o->setProperty (k, v); return var (o); }
static File storeFile() { return Library::userDir().getChildFile ("Einstellungen.json"); }
#if DTM_TESTS
static String testScript() { return File (juce::SystemStats::getEnvironmentVariable ("DTM_TESTJS", "/")).loadFileAsString(); }
#else
static String testScript() { return {}; }
#endif
static File gmdFile() { return Library::userDir().getChildFile ("Grooves.zip"); }

// Fläche, aus der sich MIDI oder WAV direkt in eine DAW-Spur ziehen lässt
struct DragTile : juce::Component
{
    DragTile (String t, std::function<File()> f) : text (std::move (t)), make (std::move (f)) { setMouseCursor (juce::MouseCursor::DraggingHandCursor); setTitle (text); }
    void paint (juce::Graphics& g) override { auto r = getLocalBounds().toFloat().reduced (1); g.setColour (juce::Colour (isMouseOver() ? 0xff74303a : 0xff5b1b27)); g.fillRoundedRectangle (r, 6); g.setColour (juce::Colour (0xfff8efdf)); g.setFont (juce::FontOptions (15.f, juce::Font::bold)); g.drawText (text, getLocalBounds(), juce::Justification::centred); }
    void mouseEnter (const juce::MouseEvent&) override { repaint(); } void mouseExit (const juce::MouseEvent&) override { repaint(); } void mouseDown (const juce::MouseEvent&) override { busy = false; }
    void mouseDrag (const juce::MouseEvent& e) override { if (busy || e.getDistanceFromDragStart() < 6) return; busy = true; const auto f = make(); if (f.existsAsFile()) juce::DragAndDropContainer::performExternalDragDropOfFiles ({ f.getFullPathName() }, false, this); }
    String text; std::function<File()> make; bool busy = false;
};

struct Web : juce::WebBrowserComponent
{
    using WebBrowserComponent::WebBrowserComponent;
    bool pageAboutToLoad (const String& u) override { return u.startsWith (getResourceProviderRoot()); }
    void newWindowAttemptingToLoad (const String& u) override { if (u.startsWith ("https://")) juce::URL (u).launchInDefaultBrowser(); }
};

class DrumEditor : public juce::AudioProcessorEditor, private juce::Timer
{
public:
    explicit DrumEditor (DrumProcessor& p) : AudioProcessorEditor (p), P (p),
        midiTile ("MIDI in eine Spur ziehen", [this] { auto q = P.project(); return makeMidi (*q, temp()); }),
        wavTile ("WAV in eine Spur ziehen", [this] { auto q = P.project(); juce::MouseCursor::showWaitCursor(); auto f = temp().getChildFile (File::createLegalFileName ((q->pats[q->cur].name.isEmpty() ? String ("Drums") : q->pats[q->cur].name) + " " + String (juce::roundToInt (q->bpm)) + "BPM.wav")); const bool ok = P.renderWav (f, 1, -1); juce::MouseCursor::hideWaitCursor(); return ok ? f : File(); })
    {
        const int w0 = P.edW, h0 = P.edH; setOpaque (true); addAndMakeVisible (midiTile); addAndMakeVisible (wavTile);
        using O = juce::WebBrowserComponent::Options; auto o = O{}
           #if JUCE_WINDOWS
            .withBackend (O::Backend::webview2).withWinWebView2Options (O::WinWebView2{}.withUserDataFolder (Library::userDir().getChildFile ("WebView")).withStatusBarDisabled().withBackgroundColour (juce::Colour (0xff3d0a14)))
           #endif
            .withNativeIntegrationEnabled().withKeepPageLoadedWhenBrowserIsHidden().withEventListener ("msg", [this] (var m) { message (juce::JSON::parse (m["x"].toString())); }).withResourceProvider ([this] (const String& u) { return resource (u); });
        if (juce::WebBrowserComponent::areOptionsSupported (o)) { web = std::make_unique<Web> (o); addAndMakeVisible (*web); }
        setResizable (true, true); setResizeLimits (560, 420, 3000, 2200); setSize (w0, h0); if (web) web->goToURL (juce::WebBrowserComponent::getResourceProviderRoot());
        P.onState = [s = juce::Component::SafePointer<DrumEditor> (this)] { if (s && s->hello) s->emit ("state", juce::JSON::parse (s->P.json())); }; startTimerHz (30);
    }
    ~DrumEditor() override { stopTimer(); P.onState = nullptr; web = nullptr; }
    void paint (juce::Graphics& g) override
    {
        g.fillAll (juce::Colour (0xff24060c)); g.setColour (juce::Colour (0xffd9b9ae)); g.setFont (juce::FontOptions (14.f));
        if (! web) g.drawFittedText (String::fromUTF8 ("Für die Oberfläche fehlt die „WebView2 Runtime“ von Microsoft.\nBitte von microsoft.com installieren und das Plugin neu öffnen.\nBis dahin spielt das Plugin über MIDI-Noten."), getLocalBounds().reduced (40), juce::Justification::centred, 6);
    }
    void resized() override { P.edW = getWidth(); P.edH = getHeight(); auto r = getLocalBounds(); auto t = r.removeFromTop (38).reduced (8, 4); midiTile.setBounds (t.removeFromLeft (juce::jmin (230, t.getWidth() / 2))); t.removeFromLeft (8); wavTile.setBounds (t.removeFromLeft (juce::jmin (230, t.getWidth()))); if (web) web->setBounds (r); }
private:
    using Res = juce::WebBrowserComponent::Resource;
    static File temp() { auto d = File::getSpecialLocation (File::tempDirectory).getChildFile ("DTM Drumcomputer"); d.createDirectory(); return d; }
    void emit (const char* n, const var& v) { if (web) web->emitEventIfBrowserIsVisible (n, obj ({ { "x", ascii (juce::JSON::toString (v, true)) } })); }
    static Res text (const String& s, const char* mime) { const auto* c = reinterpret_cast<const std::byte*> (s.toRawUTF8()); return { { c, c + s.getNumBytesAsUTF8() }, mime }; }
    static String ascii (const String& s) { String o; o.preallocateBytes (s.getNumBytesAsUTF8() + 64); for (auto p = s.getCharPointer(); ! p.isEmpty();) { const auto c = p.getAndAdvance(); if (c < 128) { o += c; continue; } juce::CharPointer_UTF16::CharType u[3] = {}; juce::CharPointer_UTF16 q (u); q.write (c); for (int i = 0; i < 2 && u[i]; ++i) o << "\\u" << String::toHexString ((int) (juce::uint16) u[i]).paddedLeft ('0', 4); } return o; }
    std::optional<Res> resource (const String& url)
    {
        auto path = url.upToFirstOccurrenceOf ("?", false, false).trimCharactersAtStart ("/"); if (path.isEmpty()) path = "index.html";
        if (path == "boot.js")
        {
            auto st = juce::JSON::parse (storeFile().loadFileAsString()); if (! st.isObject()) st = var (new juce::DynamicObject()); juce::Array<var> own; for (auto* id : IDS) if (Library::userDir().getChildFile ("Eigene/own").getChildFile (id).isDirectory()) own.add (id);
            auto safe = [] (const var& v) { return juce::JSON::toString (v, true).replace ("</", "<\\/"); }; auto js = P.json(); if (! juce::JSON::parse (js).isObject()) js = "undefined";
            return text (ascii ("window.DTM={store:" + safe (st) + ",own:" + safe (var (own)) + ",gmd:" + (gmdFile().existsAsFile() ? "true" : "false") + ",state:" + js + "};" + testScript()), "text/javascript");
        }
        if (path.startsWith ("blob/"))
        {
            const auto k = path.fromFirstOccurrenceOf ("/", false, false); if (k == "gmd") { juce::MemoryBlock m; if (gmdFile().loadFileAsData (m)) return Res { bytes (m), "application/octet-stream" }; return {}; }
            if (auto i = blobs.find (k); i != blobs.end()) { Res r { bytes (i->second), "application/octet-stream" }; blobs.erase (i); return r; } return {};
        }
        const auto file = path.fromLastOccurrenceOf ("/", false, false);
        for (int i = 0; i < BinaryData::namedResourceListSize; ++i) if (file == BinaryData::originalFilenames[i] && file != "default.json")
        { int n = 0; const char* d = BinaryData::getNamedResource (BinaryData::namedResourceList[i], n); const auto* c = reinterpret_cast<const std::byte*> (d); return Res { { c, c + n }, file.endsWith (".html") ? "text/html" : file.endsWith (".css") ? "text/css" : "text/javascript" }; }
        return {};
    }
    static std::vector<std::byte> bytes (const juce::MemoryBlock& m) { const auto* c = static_cast<const std::byte*> (m.getData()); return { c, c + m.getSize() }; }
    static bool decode (const var& a, juce::MemoryBlock& m) { juce::MemoryOutputStream o (m, false); return juce::Base64::convertFromBase64 (o, a.toString()); }
    static String clean (const var& v) { return v.toString().retainCharacters ("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789").substring (0, 40); }
    void answer (int id, const var& v, const String& err = {}) { emit ("rpc", err.isEmpty() ? obj ({ { "id", id }, { "v", v } }) : obj ({ { "id", id }, { "err", err } })); }

    void message (const var& m)
    {
        const auto t = m["t"].toString();
        if (t == "state") P.setPayload (obj ({ { "json", m["json"] }, { "r", m["r"] } }), true);
        else if (t == "hello") hello = true;
        else if (t == "play") P.playReq = (bool) m["on"];
       #if DTM_TESTS
        else if (t == "log") { std::cout << m["x"].toString() << std::endl; if (m["wav"].toString().isNotEmpty()) { std::cout << "WAV " << P.renderWav (File (m["wav"].toString()), 2, -1) << " MIDI " << makeMidi (*P.project(), temp()).getFullPathName() << std::endl; } }
       #endif
        else if (t == "fill") P.fillReq = true;
        else if (t == "hit") hit (0, (int) m["p"], (float) (double) m["v"], 0);
        else if (t == "preview") { P.clearPreview = true; if (auto* a = m["ev"].getArray()) for (auto& e : *a) hit ((double) e[0] + .05, (int) e[1], (float) (double) e[2], 1); }
        else if (t == "store") { auto s = juce::JSON::parse (storeFile().loadFileAsString()); if (! s.isObject()) s = var (new juce::DynamicObject()); s.getDynamicObject()->setProperty (m["k"].toString(), m["v"]); storeFile().getParentDirectory().createDirectory(); storeFile().replaceWithText (juce::JSON::toString (s)); }
        else if (t == "rpc") rpc (m["f"].toString(), (int) m["id"], m["a"]);
    }
    void hit (double sec, int p, float v, int kind)
    {
        if (p < 0 || p >= NP) return; const Live l { sec, p, juce::jlimit (1.f, 127.f, v), kind };
        if (kind == 0 && P.loader.busy) { if (later.size() < 16) later.push_back (l); return; } P.in.push (l);   // erst laden, dann spielen
    }
    void rpc (const String& f, int id, const var& a)
    {
        const auto kits = Library::userDir().getChildFile ("Eigene");
        if (f == "ready") { waiting.push_back (id); return; }
        if (f == "drop") { P.loader.drop (clean (a["k"])); return answer (id, true); }
        if (f == "kitdel") { if (a["k"].toString() == "gmd") gmdFile().deleteFile(); else { auto d = kits.getChildFile (clean (a["k"])); const auto p = clean (a["p"]); if (clean (a["k"]).isNotEmpty()) { if (p.isNotEmpty()) d = d.getChildFile (p); d.deleteRecursively(); } } return answer (id, true); }
        if (f == "kitadd") { juce::MemoryBlock m; auto d = kits.getChildFile (clean (a["k"])).getChildFile (clean (a["p"])); d.createDirectory(); const bool ok = decode (a["d"], m) && d.getChildFile (String ((int) a["i"]) + ".dat").replaceWithData (m.getData(), m.getSize()); return answer (id, ok, ok ? String() : "Speichern ging nicht."); }
        if (f == "blob") { juce::MemoryBlock m; gmdFile().getParentDirectory().createDirectory(); const bool ok = decode (a["d"], m) && gmdFile().replaceWithData (m.getData(), m.getSize()); return answer (id, ok, ok ? String() : "Speichern ging nicht."); }
        if (f == "oneshot")
        {
            juce::MemoryBlock m; Smp s; if (! decode (a["d"], m) || ! Library::read (std::unique_ptr<juce::AudioFormatReader> (Library::formats().createReaderFor (std::make_unique<juce::MemoryInputStream> (m, true))), s)) return answer (id, {}, "Nicht lesbar.");
            auto set = std::make_shared<Set>(); set->src = "?"; set->s.push_back (std::move (s)); P.setSample (tamb, set); P.loader.drop ("~"); P.in.push ({ .03, tamb, 110, 1 }); restore = 60; return answer (id, true);
        }
        juce::Component::SafePointer<DrumEditor> me (this);
        if (f == "get")
        {
            const auto u = a["u"].toString(); if (! u.startsWithIgnoreCase ("https://") && ! u.startsWithIgnoreCase ("http://")) return answer (id, {}, "Nur Web-Adressen.");
            juce::Thread::launch ([me, id, u] { auto m = std::make_shared<juce::MemoryBlock>(); int code = 0; bool ok = false; if (auto s = juce::URL (u).createInputStream (juce::URL::InputStreamOptions (juce::URL::ParameterHandling::inAddress).withConnectionTimeoutMs (20000).withNumRedirectsToFollow (6).withStatusCode (&code))) { s->readIntoMemoryBlock (*m, 400 * 1024 * 1024); ok = code < 400 && m->getSize() > 0; }
                juce::MessageManager::callAsync ([me, id, m, ok, code] { if (! me) return; if (! ok) return me->answer (id, {}, code >= 400 ? "Die Seite antwortet mit Fehler " + String (code) + "." : String ("Keine Verbindung.")); const auto k = "n" + String (++me->nblob); me->blobs[k] = *m; me->answer (id, k); }); }); return;
        }
        if (f == "save" || f == "wav")
        {
            const bool wav = f == "wav", stems = a["stems"]; auto name = File::createLegalFileName (a["name"].toString()); if (wav && ! stems) name << ".wav"; auto data = std::make_shared<juce::MemoryBlock>(); if (! wav && ! decode (a["d"], *data)) return answer (id, {}, "Fehler");
            chooser = std::make_unique<juce::FileChooser> (stems ? String::fromUTF8 ("Ordner für die Einzelspuren") : String ("Speichern"), File::getSpecialLocation (File::userMusicDirectory).getChildFile (stems ? String() : name)); using FB = juce::FileBrowserComponent; const int loops = juce::jlimit (1, 64, (int) a["loops"]);
            chooser->launchAsync (stems ? FB::openMode | FB::canSelectDirectories : FB::saveMode | FB::canSelectFiles | FB::warnAboutOverwriting, [me, id, wav, stems, data, loops, name] (const juce::FileChooser& c)
            {
                if (! me) return; const auto out = c.getResult(); if (out == File()) return me->answer (id, false); if (! wav) return me->answer (id, out.replaceWithData (data->getData(), data->getSize()));
                auto prj = me->P.project(); juce::Array<int> ps; if (stems) { const auto& L = prj->line[prj->lineOf (-1)]; for (int i = 0; i < NP; ++i) { bool u = prj->fillev > 0 && i >= tom1 && i <= kickL && i != sideP; for (auto& b : L.bars) for (auto v : prj->pats[b.pi].t[(size_t) i]) u |= v != 0; if (u && ! prj->mix.ch[i].mute) ps.add (i); } }
                auto* proc = &me->P; me->busyRender = true; proc->renders++; juce::Thread::launch ([me, proc, id, stems, out, ps, loops, name] { bool ok = true; if (stems) for (int i : ps) ok &= proc->renderWav (out.getChildFile (name + " " + NAMES[i] + ".wav"), loops, i); else ok = proc->renderWav (out.withFileExtension ("wav"), loops, -1); proc->renders--; juce::MessageManager::callAsync ([me, id, ok] { if (me) { me->busyRender = false; me->answer (id, ok, ok ? String() : "Schreiben ging nicht."); } }); });
            }); return;
        }
        answer (id, {}, "Unbekannt");
    }
    void timerCallback() override
    {
        if (restore > 0 && --restore == 0) { P.loader.drop ("?"); if (auto q = P.project()) { P.setSample (tamb, nullptr); P.loader.drop (q->src[tamb]); } }
        if (! hello) return; const bool b = P.loader.busy; if (b || wasBusy) emit ("load", obj ({ { "n", b ? juce::jmin (P.loader.n.load(), P.loader.of.load() - 1) : 1 }, { "of", b ? P.loader.of.load() : 1 }, { "bad", b ? 0 : P.loader.bad.load() } })); wasBusy = b;
        if (! b) { for (auto& l : later) P.in.push (l); later.clear(); for (int id : waiting) answer (id, true); waiting.clear(); }
        juce::Array<var> hits, sq; P.outq.pull ([&] (const Shown& s) { if (s.note >= 0) emit ("note", obj ({ { "n", s.note }, { "v", s.v } })); if (s.p < 0) return; if (s.live) hits.add (juce::Array<var> { s.p, s.v, s.abs, s.pi }); else sq.add (juce::Array<var> { s.p, s.v }); });
        const bool pl = P.playing; const float lv = P.level; if (! pl && ! wasPl && hits.isEmpty() && sq.isEmpty() && lv < 1e-4f && lastLv < 1e-4f) return; wasPl = pl; lastLv = lv;
        auto o = obj ({ { "play", pl }, { "host", P.hostRuns.load() }, { "bpm", P.bpmNow.load() }, { "lv", lv }, { "hits", hits }, { "seq", sq } }); if (pl && P.pAbs >= 0) o.getDynamicObject()->setProperty ("pos", juce::Array<var> { P.pPi.load(), P.pBar.load(), P.pAbs.load(), P.pSi.load() }); if (const int c = P.curReq.exchange (-1); c >= 0) o.getDynamicObject()->setProperty ("cur", c); emit ("tick", o);
    }
    DrumProcessor& P; DragTile midiTile, wavTile; std::unique_ptr<Web> web; std::unique_ptr<juce::FileChooser> chooser; std::map<String, juce::MemoryBlock> blobs; int nblob = 0, restore = 0; std::vector<int> waiting; std::vector<Live> later; bool hello = false, wasBusy = false, wasPl = false, busyRender = false; float lastLv = 0;
};
juce::AudioProcessorEditor* DrumProcessor::createEditor() { return new DrumEditor (*this); }
