#!/bin/sh
# Original quiet hall / pairing cues. Requires ffmpeg.
set -e
out="$(dirname "$0")/../public/sounds/tournament"
mkdir -p "$out"

# Soft brown-noise room, 16s loop.
ffmpeg -y -f lavfi -i "anoisesrc=color=brown:duration=16:amplitude=0.07,lowpass=f=380,highpass=f=80,alimiter=limit=0.12" \
  -codec:a libmp3lame -q:a 6 "$out/hall.mp3"

# Two short warm tones (not a piano scale).
ffmpeg -y -f lavfi -i "sine=frequency=196:duration=0.16,afade=t=in:st=0:d=0.02,afade=t=out:st=0.08:d=0.08" \
  -f lavfi -i "sine=frequency=247:duration=0.22,afade=t=in:st=0:d=0.02,afade=t=out:st=0.1:d=0.12" \
  -filter_complex "[0][1]concat=n=2:v=0:a=1,volume=0.55" \
  -codec:a libmp3lame -q:a 6 "$out/pair.mp3"

ffmpeg -y -f lavfi -i "sine=frequency=165:duration=0.28,afade=t=in:st=0:d=0.03,afade=t=out:st=0.14:d=0.14" \
  -f lavfi -i "sine=frequency=220:duration=0.36,afade=t=in:st=0:d=0.03,afade=t=out:st=0.18:d=0.18" \
  -filter_complex "[0][1]concat=n=2:v=0:a=1,volume=0.5" \
  -codec:a libmp3lame -q:a 6 "$out/round.mp3"

# Game start / "you have a board" — two-note fifth, loud enough to hear over a room.
ffmpeg -y -f lavfi -i "sine=frequency=196:duration=0.38,afade=t=in:st=0:d=0.02,afade=t=out:st=0.18:d=0.20" \
  -f lavfi -i "sine=frequency=294:duration=0.42,afade=t=in:st=0:d=0.02,afade=t=out:st=0.20:d=0.22" \
  -filter_complex "[0]volume=1.15[a];[1]volume=0.95[b];[a][b]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.88" \
  -ac 1 -ar 44100 -codec:a libmp3lame -q:a 4 "$out/board.mp3"

# Game over — ambient room chord, not a wood slam. Written next to the chess SFX.
chess="$(dirname "$0")/../public/sounds/chess"
ffmpeg -y -f lavfi -i "sine=frequency=130.81:duration=2.5" \
  -f lavfi -i "sine=frequency=196.00:duration=2.5" \
  -f lavfi -i "sine=frequency=246.94:duration=2.5" \
  -f lavfi -i "anoisesrc=color=brown:duration=2.5:amplitude=0.04,lowpass=f=400,highpass=f=60" \
  -filter_complex "[0]volume=0.28[a];[1]volume=0.22[b];[2]volume=0.14[c];[3]volume=0.7[n];[a][b][c][n]amix=inputs=4:duration=first:normalize=0,afade=t=in:st=0:d=0.28,afade=t=out:st=1.2:d=1.3,lowpass=f=1600,alimiter=limit=0.5" \
  -ac 1 -ar 44100 -codec:a libmp3lame -q:a 4 "$chess/game-end.mp3"

echo "Wrote tournament sounds to $out"
echo "Wrote ambient game-end to $chess/game-end.mp3"
