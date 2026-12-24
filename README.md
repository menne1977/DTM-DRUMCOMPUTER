# DTM Drumcomputer (VST3 und AU)

Drumcomputer mit aufgenommenen Schlagzeug-Klängen, 80 Rhythmen, Song-Ablauf und Mischpult. Läuft im Takt der DAW mit und lässt sich per MIDI spielen.

## Installieren

Die fertigen Pakete liegen unter **Releases**.

**Windows:** ZIP entpacken. Den Ordner `DTM Drumcomputer.vst3` nach `C:\Program Files\Common Files\VST3` kopieren. Danach die Plugins in der DAW neu suchen lassen.

**Mac (Intel und Apple Silicon, ab macOS 11):** ZIP entpacken. `DTM Drumcomputer.vst3` nach `/Library/Audio/Plug-Ins/VST3` kopieren, `DTM Drumcomputer.component` nach `/Library/Audio/Plug-Ins/Components`. Das AU holt seine Klänge aus dem VST3, also immer beide kopieren. Das Plugin hat kein Apple-Zertifikat. Blockiert macOS es, unter Systemeinstellungen, Datenschutz & Sicherheit auf „Trotzdem erlauben“ klicken.

## Benutzen

- **DAW-Sync** (oben): Start, Stopp und Tempo kommen aus der DAW. Ausgeschaltet läuft das Plugin mit dem eigenen Start-Knopf.
- **MIDI-Noten** spielen die Trommeln nach GM-Belegung. Die Noten 12 bis 19 schalten Muster A bis H um.
- Der Parameter **Muster** lässt sich in der DAW automatisieren.
- **Einzelausgänge** (unten bei „In der DAW“): Kick, Snare, Hi-Hat, Toms, Becken, Ride, Percussion.
- **MIDI/WAV in eine Spur ziehen** (oberste Leiste).

## Selbst bauen

CMake ab 3.22 und JUCE 9. `cmake -B build && cmake --build build --config Release`. Unter Windows danach den Ordner `kits` nach `DTM Drumcomputer.vst3/Contents/Resources/` kopieren.

## Herkunft und Lizenzen

Copyright (C) 2026 menne1977. Der Programmcode steht unter der GNU AGPLv3 (nur Version 3), siehe `LICENSE`. Die Klänge in `kits` haben eigene Lizenzen, siehe `LIZENZEN.txt`. Das Plugin benutzt [JUCE](https://juce.com) und Steinbergs VST3-SDK.
