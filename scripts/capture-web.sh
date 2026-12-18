#!/usr/bin/env bash
# Capture the demo's pages from the web (WASM) host.
# Usage: scripts/capture-web.sh <url> <out-dir>
set -uo pipefail
url="${1:?usage: capture-web.sh <url> <out-dir>}"
out="${2:?usage: capture-web.sh <url> <out-dir>}"
mkdir -p "$out"
export AGENT_BROWSER_SESSION="nsh-sg-$(date +%s)"

while IFS='|' read -r id title; do
  agent-browser open "$url" >/dev/null 2>&1
  sleep 2
  agent-browser click "[aria-label=\"$title\"]" >/dev/null 2>&1
  sleep 1.5
  agent-browser screenshot "$out/web-$id.png" >/dev/null 2>&1
  echo "✓ web-$id.png"
done <<'PAGES'
overview|Overview
controls|Controls
forms|Forms
overlays|Overlays
navigation|Navigation
collections|Collections
editors|Editors
layout|Layout
text|Text & Type
media|Media
platform|Platform Matrix
coverage|Coverage
showcase-store|Showcase · Store
showcase-detail|Showcase · Detail
showcase-settings|Showcase · Settings
showcase-downloads|Showcase · Downloads
PAGES

agent-browser close >/dev/null 2>&1
