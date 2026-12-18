#!/usr/bin/env bash
# Capture the demo's pages from the native macOS host.
# Usage: scripts/capture-macos.sh <out-dir> <page-id>...
# Each page starts its own host (NSH_SG_PAGE selects the initial route).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NSH="${NSH_BIN:-$HOME/.nsh/bin/nsh}"
out="${1:?usage: capture-macos.sh <out-dir> <page-id>...}"
shift
mkdir -p "$out"

cleanup() {
  pkill -f "nsh run --target macos" 2>/dev/null
  pkill -f "nsh-macos-host" 2>/dev/null
}

wait_dead() {
  for _ in $(seq 1 40); do
    pgrep -f "nsh-macos-host" >/dev/null 2>&1 || return 0
    sleep 0.25
  done
}
trap cleanup EXIT

for page in "$@"; do
  cleanup
  wait_dead
  entry="${NSH_ENTRY:-.}"
  (cd "$ROOT" && NSH_SG_PAGE="$page" "$NSH" run "$entry" --target macos --window-size 1440x900 >"/tmp/nsh-sg-macos-$page.log" 2>&1) &
  bounds=""
  for _ in $(seq 1 60); do
    bounds="$(osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to get {position, size} of window 1' 2>/dev/null)"
    [ -n "$bounds" ] && break
    sleep 0.5
  done
  if [ -z "$bounds" ]; then
    echo "✗ $page: no window (see /tmp/nsh-sg-macos-$page.log)"
    continue
  fi
  caffeinate -u -t 2 >/dev/null 2>&1
  # The host may open minimized or behind another Space: raise it explicitly.
  for _ in $(seq 1 20); do
    osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to perform action "AXRaise" of window 1' >/dev/null 2>&1
    osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to set value of attribute "AXMinimized" of window 1 to false' >/dev/null 2>&1
    osascript -e 'tell application "System Events" to set frontmost of process "nsh-macos-host" to true' >/dev/null 2>&1
    size="$(osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to get size of window 1' 2>/dev/null)"
    case "$size" in *1440*) break ;; esac
    sleep 0.4
  done
  host_pid="$(pgrep -f "nsh-macos-host --dev-server" | tail -1)"
  wid="$(swift "$ROOT/scripts/window-id.swift" nsh-macos-host "$host_pid" 2>/dev/null)"
  if [ -z "$wid" ]; then
    echo "✗ $page: no window id"
    continue
  fi
  for attempt in 1 2 3 4; do
    sleep 1.5
    screencapture -x -o -l"$wid" "$out/mac-$page.png"
    width="$(sips -g pixelWidth "$out/mac-$page.png" 2>/dev/null | awk '/pixelWidth/{print $2}')"
    if [ "${width:-0}" -ge 1000 ]; then break; fi
    # Still a Dock thumbnail: raise again and retry.
    osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to perform action "AXRaise" of window 1' >/dev/null 2>&1
    osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to set value of attribute "AXMinimized" of window 1 to false' >/dev/null 2>&1
    osascript -e 'tell application "System Events" to set frontmost of process "nsh-macos-host" to true' >/dev/null 2>&1
  done
  echo "✓ $page -> $out/mac-$page.png (window $wid, ${width:-?}px)"
done
cleanup
