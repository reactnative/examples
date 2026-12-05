#!/usr/bin/env bash
# Drives the example in Expo Go with agent-device, and checks that "Jump to D"
# scrolls the list to the D section.
#
# Usage: bash agents/agent-device.sh ios|android <out.png>
#
# Metro and Expo Go must already be running with the project open: run
# `EXPO_NO_DEV_MENU=1 bun run start` in this folder, then press i (iOS
# Simulator) or a (Android emulator). The script opens the project's URL in
# Expo Go again, restarting Expo Go so that the list starts at the top, and
# then:
# - takes a snapshot, finds the "Jump to D" button by its label and presses
#   it, waiting for the screen to settle;
# - prints a snapshot, and fails unless "Daisy" and the "D" header are on
#   screen. iOS reports the header as text, Android as a group;
# - saves a screenshot to <out.png>, at 2 pixels per point on iOS, and
#   closes the session, which stops Expo Go.

set -euo pipefail

platform="${1:-}"
out="${2:-}"

case "$platform" in
  ios)
    app=host.exp.Exponent
    header='role=text label="D"'
    ;;
  android)
    app=host.exp.exponent
    header='role=group label="D"'
    ;;
  *)
    echo "Usage: bash agents/agent-device.sh ios|android <out.png>" >&2
    exit 2
    ;;
esac

if [[ "$out" != *.png ]]; then
  echo "Usage: bash agents/agent-device.sh ios|android <out.png>" >&2
  exit 2
fi

ad=node_modules/.bin/agent-device

# The URL `expo start` opens when it runs without a terminal: its parameters
# keep Expo Go's developer menu and tools button closed for this launch.
url='exp://127.0.0.1:8081?__expo_disable_fab=1&__expo_disable_auto_launch=1&__expo_disable_onboarding=1'

"$ad" open "$app" "$url" --platform "$platform" --relaunch
# On Android, open returns while Expo Go still loads the project.
"$ad" wait 'role=button label="Jump to D"' 30000
"$ad" snapshot -i
"$ad" press 'role=button label="Jump to D"' --settle
"$ad" snapshot -i

if ! "$ad" is visible 'label="Daisy"' >/dev/null 2>&1 ||
  ! "$ad" is visible "$header" >/dev/null 2>&1; then
  "$ad" close >/dev/null 2>&1 || true
  echo "FAIL: \"Daisy\" and the \"D\" header are not both on screen after the press." >&2
  exit 1
fi
echo "OK: \"Daisy\" and the \"D\" header are on screen after the press."

# iOS Simulators save 1 pixel per point by default. Android refuses
# --pixel-density and saves the screen's pixels.
if [[ "$platform" == ios ]]; then
  "$ad" screenshot "$out" --pixel-density 2
else
  "$ad" screenshot "$out"
fi
"$ad" close
