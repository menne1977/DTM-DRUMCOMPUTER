#!/bin/bash
# Holt Oberfläche und Klänge aus dem Programm-Ordner
D=${1:-/home/claude/drum}; mkdir -p web kits
cp $D/web/{index.html,app.js,styles.js,import.js,fonts.css} web/; cp $D/app/kits/index.js web/index.js
sed -i 's#kits/index.js#index.js#' web/index.html
rm -rf kits; cp -r $D/app/kits kits; rm -f kits/manifest.js kits/index.js
# Umlaute als Codes schreiben, damit jede Webansicht sie richtig zeigt
python3 - <<'P'
import re
for f in('index.html','app.js','styles.js','import.js','index.js','fonts.css'):
    p='web/'+f;s=open(p,encoding='utf-8').read()
    e=(lambda m:'&#%d;'%ord(m[0])) if f.endswith('html') else (lambda m:'\\%x '%ord(m[0])) if f.endswith('css') else (lambda m:''.join('\\u%04x'%int.from_bytes(m[0].encode('utf-16-be')[i:i+2],'big') for i in range(0,len(m[0].encode('utf-16-be')),2)))
    open(p,'w',encoding='ascii').write(re.sub(r'[^\x00-\x7f]',e,s))
P
