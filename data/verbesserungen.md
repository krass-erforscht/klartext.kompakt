# Verbesserungen

Hier hält die App fest, was sie selbst verbessert hat (Datum, ein Satz).

- 2026-10-28: render.js setzt das Titelbild höchstens auf zwei Folien, und der Text hält Abstand zu einer mehrzeiligen Quellenzeile (kleinere Schrift auf der letzten Folie).
- 2026-10-28: Videos für Nachrichten: find-video.js sucht zuerst auf Wikimedia Commons (Weltraum-Archive nur mit --weltraum) und versucht es bei Überlastung (429) erneut; Symbolvideos sind jetzt auch mit Kurz-Nachweis sichtbar als „Symbolvideo“ gekennzeichnet.
- 2026-10-29: comments.js meldet Kommentare, die Instagram nicht über die Schnittstelle herausgibt (private oder als Spam markierte Konten), damit der Nutzer sie von Hand ansehen kann.
- 2026-11-01: CLAUDE.md: Hinweis, zu Beginn `git checkout main && git pull origin main` auszuführen (losgelöster HEAD trat in vier Läufen auf).
- 2026-11-02: find-image.js und find-video.js nutzen einen optionalen Wikimedia-Schlüssel (WIKIMEDIA_TOKEN), damit die Bildsuche nicht mehr an „zu viele Anfragen“ scheitert; ohne Schlüssel bleibt alles wie bisher.
- 2026-11-03: Auswahl wie bei krass.erforscht: Uhrzeit, Format, Schwerpunkt und Ton richten sich ab sofort nach der besten Reichweite (choose.js), mit fairer Chance für wenig Getestetes und jedem 4. Tag zum Weiterlernen.
- 2026-11-04: publish.js prüft vor jedem Post, ob derselbe Beitrag in den letzten 6 Stunden schon erschienen ist, und postet dann nicht noch einmal.
- 2026-11-04 (mittags): find-video.js bricht einzelne Anfragen nach 20 s ab, damit die Videosuche bei Wikimedia-Drosselung nicht minutenlang hängt.
- 2026-11-05: find-video.js bricht die ganze Suche nach 90 s ab (Gesamtzeitlimit, nicht nur pro Anfrage), damit Läufe bei Wikimedia-Drosselung nicht hängen bleiben.
- 2026-11-09: publish.js wertet „request limit“ bei media_publish nicht mehr als Fehler, wenn der Beitrag trotzdem erschienen ist (ID wird übernommen); insights.js fragt jeden Post höchstens einmal am Tag ab und Posts älter als 30 Tage nicht mehr, damit das Anfrage-Limit seltener erreicht wird. Fehlende Media-ID vom 7.11. (TikTok) nachgetragen.
- 2026-11-10 (abends): analyse.js behält jetzt den Abschnitt „Erkenntnisse“ und berechnet nur die Tabellen neu; vorher gingen die täglichen Erkenntnisse bei jedem Lauf verloren.
- 2026-11-11 (abends): find-image.js zählt die Kandidaten pro Post weiter, statt sie bei jedem neuen Suchbegriff ab 1 zu überschreiben; Fotos früherer Suchen bleiben so zum Vergleich erhalten.
- 2026-11-12 (abends): find-video.js speichert zu jedem Videokandidaten sofort eine Nachweis-Datei (Lizenz, Quelle) und zählt Kandidaten weiter, statt sie bei jedem Suchbegriff zu überschreiben; so geht bei einem Zeitlimit-Abbruch die Herkunft eines geladenen Videos nicht mehr verloren.
- 2026-11-13 (mittags): find-image.js speichert zu jedem Bildkandidaten eine Nachweis-Datei (<post-id>-<n>.json mit Lizenz, Urheber, Quelle), damit kein gutes Foto mehr mangels zuordenbarer Lizenz wegfällt.
- 2026-11-15 (mittags): publish.js meldet nach einem Instagram-Fehler, der trotzdem zur Veröffentlichung geführt hat, jetzt „Fehler gemeldet, Beitrag aber erschienen“ statt des irreführenden „Schon veröffentlicht, poste nicht noch einmal“.
- 2026-11-16: Von krass.erforscht übernommen: tägliche Algorithmus-Analyse (analyse.js, strategie.md, ein Test pro Post), Zuschaudauer und Follower in insights.js, Uhrzeit im Verhältnis zum Format-Median und neues Fenster 20:45 (Vorbereitung im früheren Lauf), Video-Reel-Texte in der sicheren Zone, zweiter Versuch bei Reel-Verarbeitungsfehler, Zahl und Einheit nicht getrennt, Kommentarregel „bei Witzen mitspielen“.
- 2026-11-16 (abends): Neue Richtung wie bei krass.erforscht: Sprecherstimme (stimme/), mitlaufende Untertitel und Szenenschnitte (clips.js, bilder-video.js) im Video-Reel, Format immer Video, Vorbilder-Auswertung in strategie.md, Läufe zeitlich von krass.erforscht getrennt.
- 2026-11-16 (abends): Videos werden zusätzlich unter docs/v/ über GitHub Pages ausgeliefert (richtiger Dateityp, sofort verfügbar), jsDelivr nur noch als Ersatz.
- 2026-11-19: insights.js prüft vor dem Abrufen der Zahlen, dass der Token zu @tagesbild.kompakt gehört (wie publish.js und comments.js), weil beide Accounts dieselbe Cloud-Umgebung nutzen.
- 2026-11-24: find-video.js überspringt nach einer Wikimedia-Drosselung (429) die übrigen Wikimedia-Downloads, damit NASA-Kandidaten noch vor dem 90-s-Zeitlimit geladen werden (Test „atomic clock“: vorher 0, jetzt 2 Kandidaten).
- 2026-12-01: Stimmprüfung in stimme/sprechen.py zählte „über hundert“ (gehört „100“ = „einhundert“) und „fünfzigmal“ (gehört „50 mal“) als falsch gesprochene Zahl – jeder solche Satz wurde 4-mal umsonst neu aufgenommen. Behoben, Aufnahme danach ohne Warnungen und deutlich schneller.
- 2026-12-03: Hochformat-Fotos in 3D-Szenen (szenen/daten/scene.html, Typ foto) werden kleiner gezeigt, damit sie die Zeile unter der großen Zahl nicht mehr verdecken.
- 2026-12-05: szene.js schreibt voice.txt erst nach erfolgreicher Aufnahme – ein abgebrochener Lauf hatte sonst die alte Aufnahme für aktuell gehalten.
- 2026-12-05 (mittags): szene.js liest die Post-Datei vor dem Schreiben neu ein und setzt nur Video-Felder – eine während des Baus ergänzte Caption wurde sonst überschrieben (publish.js brach deshalb ab).
- 2026-12-08: Kurswechsel nach verfehltem Ziel (Nutzer: „du entscheidest“): Themenfilter, Foto-Einstieg, neues Ziel bis 22.12. (siehe CLAUDE.md).
- 2026-12-08: `szene.js` schätzt vor der Sprachaufnahme die Videolänge (0,43 s pro Wort bei Tempo 1,2) und bricht bei über 46 s ab – ein zu langer Text kostete heute eine komplette zweite Aufnahme.
- 2026-12-08: Musik nur noch von incompetech und ccMixter (CC BY), Internet Archive gesperrt – dort standen Stücke mit unsicherer Lizenz (Wunsch des Nutzers).
- 2026-12-08: Die 18 gesperrten Internet-Archive-Stücke aus music/library.json entfernt (auf Wunsch des Nutzers). Geprüft: Das einzige je benutzte („A Grain of Wheat“, 28.10. 18:12) lief nur in einem Test von video-reel.js, in keinem veröffentlichten Post.
- 2026-12-10: `stimme/einrichten.sh` richtet die Stimme in /tmp/cb nur ein, wenn sie fehlt (in neuen Containern jedes Mal nötig) – ein Befehl statt drei, gleich zu Beginn im Hintergrund startbar.
- 2026-12-11: Stimmprüfung trennt Buchstabe und Ziffer („V8“ → „v acht“): vorher meldete `pruefen.py` beim gesprochenen „Fau-Acht“ fälschlich „Zahl fehlt“ und brach ab, obwohl die Stimme richtig war.
- 2026-12-11: slot.js hält die Fenster-Wahl des Tages in data/slot-heute.json fest – neue Reichweiten-Zahlen im Laufe des Tages haben die Wahl umgeworfen (Mittagslauf: spät, Spätlauf: mittags), der fertige GTA-Post wäre liegen geblieben.
- 2026-12-12: publish.js versucht ein Reel nach „Video-Verarbeitung: ERROR“ beim zweiten Mal über jsDelivr statt GitHub Pages (heute holte Instagram die Pages-Datei nicht ab).
- 2026-12-14: insights.js bricht jeden Instagram-Abruf nach 30 s ab (hing heute ohne Ende) und übernimmt keine gesunkene Reichweite mehr (Instagram meldete plötzlich 0 für fast alle Posts und hätte die echten Zahlen überschrieben).

- 2026-12-24: szene.js meldet zu lange Zeitstrahl-Texte (über 17 Zeichen) sofort, statt sie überlappend zu rendern.
- 2026-12-25: szenen/render3d.js rechnet die 3D-Bilder mit bis zu 3 Browsern gleichzeitig (RENDER_JOBS), im Test bildgenau gleich und rund 30 % schneller.
- 2026-12-26: stimme/parallel.py nimmt die Stimme in zwei Hälften gleichzeitig auf (vor szene.js aufrufen), etwa halbe Wartezeit.
