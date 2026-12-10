#!/bin/sh
# Richtet die Stimme (Chatterbox + Whisper) in /tmp/cb ein, nur wenn sie fehlt oder unvollständig ist.
# Jeder neue Container startet ohne /tmp/cb; am besten gleich zu Beginn des Laufs im Hintergrund starten (ca. 5–8 Minuten):
#   sh stimme/einrichten.sh &
if /tmp/cb/bin/python -c "import chatterbox, faster_whisper" 2>/dev/null; then echo "Stimme bereit (/tmp/cb)"; exit 0; fi
echo "Richte Stimme in /tmp/cb ein …"
python3 -m venv /tmp/cb \
  && /tmp/cb/bin/pip install -q --index-url https://download.pytorch.org/whl/cpu torch torchaudio \
  && /tmp/cb/bin/pip install -q chatterbox-tts faster-whisper \
  && /tmp/cb/bin/python -c "import chatterbox, faster_whisper" && echo "Stimme bereit (/tmp/cb)"
