#!/bin/sh
# Rebuild wooden board SFX from CC0 Freesound recordings (el_boss / Chess Puzzle Blitz).
# Requires ffmpeg and network.
set -e
src="$(mktemp -d)"
out="$(cd "$(dirname "$0")/.." && pwd)/public/sounds/chess"
trap 'rm -rf "$src"' EXIT

fetch() {
  curl -fsSL -A "vinirjichess-sounds" --max-time 30 -o "$src/$2" "$1"
}

fetch "https://cdn.freesound.org/previews/546/546118_9129912-hq.mp3" slide.mp3
fetch "https://cdn.freesound.org/previews/546/546119_9129912-hq.mp3" place.mp3
fetch "https://cdn.freesound.org/previews/546/546120_9129912-hq.mp3" capture.mp3

peak() {
  ffmpeg -y -hide_banner -loglevel error -i "$1" -ac 1 -ar 44100 \
    -af "$3,alimiter=limit=0.92:attack=1:release=20,afade=t=in:d=0.001" \
    -c:a libmp3lame -b:a 192k "$2"
}

peak "$src/place.mp3" "$out/move.mp3" "highpass=f=80,volume=10.5dB,afade=t=out:st=0.088:d=0.022"
peak "$src/capture.mp3" "$out/capture.mp3" "highpass=f=70,volume=1.0dB,afade=t=out:st=0.195:d=0.035"
peak "$src/slide.mp3" "$out/illegal.mp3" "asetrate=48000*0.84,aresample=44100,lowpass=f=1100,volume=18dB,afade=t=out:st=0.26:d=0.07"

ffmpeg -y -hide_banner -loglevel error -i "$src/place.mp3" -filter_complex \
  "[0:a]highpass=f=80,volume=10.5dB,asplit=2[a][b];[b]adelay=95:all=1,volume=0.86[c];[a][c]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.92,afade=t=out:st=0.22:d=0.05" \
  -ac 1 -ar 44100 -c:a libmp3lame -b:a 192k "$out/castle.mp3"

ffmpeg -y -hide_banner -loglevel error -i "$src/place.mp3" -filter_complex \
  "[0:a]highpass=f=90,treble=g=5:f=2800,volume=10.2dB,alimiter=limit=0.92,afade=t=out:st=0.088:d=0.022" \
  -ac 1 -ar 44100 -c:a libmp3lame -b:a 192k "$out/check.mp3"

ffmpeg -y -hide_banner -loglevel error -i "$src/place.mp3" -filter_complex \
  "[0:a]highpass=f=80,volume=10.5dB,asplit=2[a][b];[b]asetrate=48000*1.05,aresample=44100,adelay=108:all=1,volume=0.78[c];[a][c]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.92,afade=t=out:st=0.24:d=0.05" \
  -ac 1 -ar 44100 -c:a libmp3lame -b:a 192k "$out/promotion.mp3"

echo "Wrote wooden board sounds to $out"
echo "Game-end is ambient (scripts/emit-tournament-sounds.sh), not rebuilt here."
