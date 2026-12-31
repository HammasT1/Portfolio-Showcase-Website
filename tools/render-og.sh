#!/usr/bin/env bash
# Renders tools/og-cover.html to assets/og-cover.png (1200x630) with
# headless Chrome/Chromium. Run from anywhere: bash tools/render-og.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)}"
if [ -z "$CHROME" ]; then
  echo "Chrome/Chromium not found. Set CHROME=/path/to/chrome and retry." >&2
  exit 1
fi

"$CHROME" --headless=new --disable-gpu --hide-scrollbars \
  --allow-file-access-from-files \
  --force-device-scale-factor=1 \
  --window-size=1200,630 \
  --virtual-time-budget=5000 \
  --screenshot="$PWD/assets/og-cover.png" \
  "file://$PWD/tools/og-cover.html" 2>/dev/null

# Share previews use a JPEG: WhatsApp skips large images (~300 KB+).
if command -v ffmpeg >/dev/null; then
  ffmpeg -v error -y -i assets/og-cover.png -q:v 3 assets/og-cover.jpg
  rm assets/og-cover.png
  echo "Wrote assets/og-cover.jpg ($(du -h assets/og-cover.jpg | cut -f1))"
else
  echo "Wrote assets/og-cover.png ($(du -h assets/og-cover.png | cut -f1))."
  echo "Install ffmpeg (or convert it yourself) to get the smaller og-cover.jpg the site uses." >&2
fi
