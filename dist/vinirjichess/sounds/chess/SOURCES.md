# Chess sound sources (vinirjichess)

Wooden piece-on-board recordings, not synthesizer knocks and not Lichess piano/bells.

All source files are **CC0 1.0** (public domain) from [el_boss — Chess Puzzle Blitz SFX](https://freesound.org/people/el_boss/packs/30764/), recorded on a wooden chess set.

| File              | Event                         | Source |
|-------------------|-------------------------------|--------|
| `move.mp3`        | Quiet piece set-down          | [Piece Placement](https://freesound.org/people/el_boss/sounds/546119/) |
| `capture.mp3`     | Capture (two pieces meet)     | [Piece Capture](https://freesound.org/people/el_boss/sounds/546120/) |
| `check.mp3`       | Check (same wood, more treble)| Piece Placement, EQ |
| `castle.mp3`      | Castling (two placements)     | Piece Placement, doubled |
| `promotion.mp3`   | Promotion (place + brighter tap) | Piece Placement, doubled |
| `illegal.mp3`     | Illegal (muffled wood scrape) | [Piece Slide](https://freesound.org/people/el_boss/sounds/546118/) |

`game-end.mp3` is an original ambient room chord (not the wooden board slam). Rebuild it with `scripts/emit-tournament-sounds.sh`.

Live/computer also play `/sounds/tournament/board.mp3` when a game starts and `/sounds/tournament/round.mp3` as a first-move reminder. Those files are original to Vinirji Chess (see `../tournament/SOURCES.md`).

Rebuild: `scripts/build-chess-sounds.sh` (needs `ffmpeg` and network).
