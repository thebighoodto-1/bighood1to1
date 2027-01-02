#!/bin/bash
# Readies songs for public/music: bake-music.sh DIR_OF_MP3S name name ... Same loudness for all (-18 LUFS, by turning down only, so nothing is squashed),
# dead air cut off both ends, 112 kbit/s. Only music that is free to share goes in; src/audio/songs.js has where each came from.
set -e; in=$1; shift; out=$(dirname "$0")/../public/music
bake() { local i=$(ffmpeg -nostdin -hide_banner -i "$in/$1.mp3" -af ebur128 -f null - 2>&1 | grep 'I:' | tail -1 | grep -oE '\-[0-9.]+'); ffmpeg -nostdin -v error -y -i "$in/$1.mp3" -map 0:a -map_metadata -1 -af "volume=$(echo "-18 - ($i)" | bc)dB,silenceremove=start_periods=1:start_threshold=-60dB,areverse,silenceremove=start_periods=1:start_threshold=-58dB,afade=t=in:d=1.2,areverse,afade=t=in:d=0.05" -codec:a libmp3lame -abr 1 -b:a 112k -ar 44100 "$out/$1.mp3"; echo "$1 was $i LUFS"; }
for n in "$@"; do bake "$n" & done; wait
