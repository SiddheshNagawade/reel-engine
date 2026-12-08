#!/bin/sh
# The heavy program parts of ReelEngine live on the T7, not on the Mac (2026-12-08, he wants the Mac kept free):
# node_modules, the Python environments (.venv, .venv-mlx, .venv-tts), models/ and the AI-model cache
# (~/.cache/huggingface: Whisper, TTS voices). The T7 is exFAT, which can't hold the links these tools need, so they
# sit in a Mac-format container file on it: <T7>/ReelEngine/ReelEngine-System.sparsebundle, opened at
# /Volumes/ReelEngine-System. The project folder and ~/.cache only hold small links into it.
#
#   sh scripts/sysdisk.sh          open the container (does nothing if it is already open)
#   sh scripts/sysdisk.sh quiet    same, prints nothing when all is fine (used by hooks and npm pre-scripts)
#   sh scripts/sysdisk.sh eject    close the container, then eject the T7 so it can be unplugged safely
#   sh scripts/sysdisk.sh status   say what is open
IMG="/Volumes/T7 Shield/ReelEngine/ReelEngine-System.sparsebundle"
VOL="/Volumes/ReelEngine-System"
T7="/Volumes/T7 Shield"

open_it() {
  if [ -d "$VOL" ]; then
    [ "$1" = quiet ] || echo "ReelEngine-System is open."
    return 0
  fi
  if [ ! -e "$IMG" ]; then
    echo "The T7 Shield is not plugged in: the editing tools live on it. Plug it in and run this again." >&2
    return 1
  fi
  hdiutil attach -quiet "$IMG" || { echo "Could not open $IMG" >&2; return 1; }
  [ "$1" = quiet ] || echo "ReelEngine-System opened."
}

case "$1" in
  eject)
    if [ -d "$VOL" ]; then
      if ! hdiutil detach -quiet "$VOL"; then
        echo "ReelEngine-System is still in use. Close Remotion Studio / previews / renders first. Using it now:" >&2
        lsof +f -- "$VOL" 2>/dev/null | awk 'NR>1 {print "  " $1 " (pid " $2 ")"}' | sort -u >&2
        exit 1
      fi
    fi
    if [ -d "$T7" ]; then diskutil eject "$T7" && echo "The T7 can be unplugged now."; fi
    ;;
  status)
    [ -d "$T7" ] && echo "T7 Shield: plugged in" || echo "T7 Shield: not plugged in"
    [ -d "$VOL" ] && echo "ReelEngine-System: open ($(df -h "$VOL" | awk 'NR==2 {print $3 " used"}'))" || echo "ReelEngine-System: closed"
    ;;
  quiet) open_it quiet ;;
  *) open_it ;;
esac
