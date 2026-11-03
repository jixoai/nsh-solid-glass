#!/usr/bin/env bash
# Capture the corner probe from the native macOS host.
# Usage: capture-macos.sh <out-dir>
# Only touches the host it starts (kills its own process tree), so it does not
# disturb other nsh hosts that may be running (e.g. the demo's capture script).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
NSH="${NSH_BIN:-$HOME/.nsh/bin/nsh}"
out="${1:?usage: capture-macos.sh <out-dir>}"
mkdir -p "$out"

run_pid=""
cleanup() {
  if [ -n "$run_pid" ]; then
    pkill -P "$run_pid" 2>/dev/null
    kill "$run_pid" 2>/dev/null
  fi
}
trap cleanup EXIT

"$NSH" run "$ROOT" --target macos --window-size 1460x1030 >/tmp/nsh-corner-macos.log 2>&1 &
run_pid=$!

bounds=""
for _ in $(seq 1 120); do
  bounds="$(osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to get {position, size} of window 1' 2>/dev/null)"
  [ -n "$bounds" ] && break
  sleep 0.5
done
if [ -z "$bounds" ]; then
  echo "no window (see /tmp/nsh-corner-macos.log)"
  exit 1
fi
caffeinate -u -t 2 >/dev/null 2>&1

# The host is a child of the `nsh run` process we started.
host_pid="$(pgrep -P "$run_pid" -f nsh-macos-host | tail -1)"
[ -z "$host_pid" ] && host_pid="$(pgrep -f "nsh-macos-host --dev-server" | tail -1)"

for _ in $(seq 1 30); do
  osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to perform action "AXRaise" of window 1' >/dev/null 2>&1
  osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to set value of attribute "AXMinimized" of window 1 to false' >/dev/null 2>&1
  osascript -e 'tell application "System Events" to set frontmost of process "nsh-macos-host" to true' >/dev/null 2>&1
  size="$(osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to get size of window 1' 2>/dev/null)"
  case "$size" in *1440*) break ;; esac
  sleep 0.4
done

wid="$(swift /Users/kzf/Development/GitHub/jixoai/nsh-solid-glass/scripts/window-id.swift nsh-macos-host "$host_pid" 2>/dev/null)"
if [ -z "$wid" ]; then
  wid="$(swift /Users/kzf/Development/GitHub/jixoai/nsh-solid-glass/scripts/window-id.swift nsh-macos-host 2>/dev/null)"
fi
[ -z "$wid" ] && { echo "no window id"; exit 1; }

for attempt in 1 2 3 4; do
  sleep 1.5
  screencapture -x -o -l"$wid" "$out/probe-macos.png"
  width="$(sips -g pixelWidth "$out/probe-macos.png" 2>/dev/null | awk '/pixelWidth/{print $2}')"
  if [ "${width:-0}" -ge 1000 ]; then break; fi
  osascript -e 'tell application "System Events" to tell process "nsh-macos-host" to perform action "AXRaise" of window 1' >/dev/null 2>&1
  osascript -e 'tell application "System Events" to set frontmost of process "nsh-macos-host" to true' >/dev/null 2>&1
done
echo "probe-macos.png (window $wid, ${width:-?}px)"
