#!/usr/bin/env bash
# Drives the example in Expo Go with mobile-agent, and checks that "Jump to D"
# scrolls the list to the D section.
#
# Usage: bash agents/mobile-agent.sh ios|android <out.jpg>
#
# Metro and Expo Go must already be running with the project open: run
# `EXPO_NO_DEV_MENU=1 bun run start` in this folder, then press i (iOS
# Simulator) or a (Android emulator). The variable keeps Expo Go's tools
# button hidden. The script then:
# - attaches to Expo Go. On Android, open brings Expo Go's home screen to the
#   front, and Back returns to the project, then the script waits for the
#   screen to settle;
# - scrolls the list to the top with "Jump to A", so that the jump starts
#   there;
# - takes a snapshot, finds the "Jump to D" button by its label and clicks it,
#   then waits for the screen to settle;
# - prints a snapshot, and fails unless it lists "Daisy" and the "D" header.
#   The header has a ref ("D" [ref=eN]); the letter inside the button has
#   none;
# - saves a screenshot to <out.jpg> (mobile-agent saves JPEG), 1748 pixels
#   on its longest edge, and closes the session, leaving Expo Go running for
#   the next run.

set -euo pipefail

platform="${1:-}"
out="${2:-}"

case "$platform" in
  ios) app=host.exp.Exponent ;;
  android) app=host.exp.exponent ;;
  *)
    echo "Usage: bash agents/mobile-agent.sh ios|android <out.jpg>" >&2
    exit 2
    ;;
esac

if [[ "$out" != *.jpg ]]; then
  echo "Usage: bash agents/mobile-agent.sh ios|android <out.jpg>" >&2
  exit 2
fi

ma=node_modules/.bin/mobile-agent

"$ma" open "$app" --platform "$platform"
if [[ "$platform" == android ]]; then
  "$ma" press Back
  "$ma" wait --settle
fi
"$ma" wait 'text==Jump to D'
"$ma" click 'text==Jump to A'
"$ma" wait --settle

"$ma" snapshot -i
"$ma" click 'text==Jump to D'
"$ma" wait --settle
snapshot=$("$ma" snapshot)
echo "$snapshot"

if ! grep -q 'text "Daisy"' <<<"$snapshot" ||
  ! grep -q '"D" \[ref=' <<<"$snapshot"; then
  "$ma" close --keep >/dev/null 2>&1 || true
  echo "FAIL: the snapshot after the press does not list both \"Daisy\" and the \"D\" header." >&2
  exit 1
fi
echo "OK: the snapshot after the press lists \"Daisy\" and the \"D\" header."

"$ma" screenshot "$out" --max-dimension 1748
"$ma" close --keep
