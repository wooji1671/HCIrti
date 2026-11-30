#!/bin/sh
# Background music: bring the owner's three tracks to one loudness and encode them as MP3.
# Usage: sh scripts/assets/build-audio.sh <dir with pixel_adventures.mp3, adventure_begins.ogg, 8bit_bossa.mp3>
# Each file gets a plain gain (no compression) from its measured integrated loudness to TARGET LUFS;
# the MP3 encoder lands about 0.5 LU lower, the same for all three (−24.5 LUFS in the end:
# first −18.5, then the owner asked for half the volume, i.e. −6 dB).
set -e
SRC=$1; OUT=public/audio; TARGET=-24
mkdir -p "$OUT"
enc() {
  m=$(ffmpeg -hide_banner -nostats -i "$SRC/$1" -af loudnorm=print_format=summary -f null - 2>&1 | grep "Input Integrated" | grep -oE "\-?[0-9]+\.[0-9]+")
  g=$(python3 -c "print(round($TARGET - ($m), 2))")
  ffmpeg -hide_banner -loglevel error -y -i "$SRC/$1" -map 0:a:0 -map_metadata -1 -af "volume=${g}dB" -c:a libmp3lame -b:a 128k -ar 44100 -ac 2 "$OUT/$2"
  echo "$2: was $m LUFS, gain ${g} dB"
}
enc pixel_adventures.mp3 start.mp3     # start screen
enc adventure_begins.ogg play.mp3      # the story
enc 8bit_bossa.mp3 result.mp3          # result and after
