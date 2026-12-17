# A second soundtrack, made on Higgsfield

The film in this repo ships with its own soundtrack from `score.py`: song, singing voice and effects, all from Python's standard library. This folder holds a second one, made with generative audio on [Higgsfield](https://higgsfield.ai). It has a score, Japanese dialogue for all seven characters and effects, and it is mixed to picture by `mix.py`.

No audio is committed. The generated takes, the licensed library recordings and the final mix stay out of the repo, so everything here is a recipe. Running it again calls paid generation and gives new takes. The choices in `data/` describe the takes from the original run.

## What is in it

- **Score:** 14 cues from ElevenLabs Music v2.5. Four full-length suites, two sung choruses on the lyric from [SONG.md](../SONG.md), and short cues for the noir watch, the prison seal, the shrine and the ending. The edit cuts them together on the film's 160 BPM grid; `data/music_phase.json` measures each take's beat phase against that grid.
- **Dialogue:** 48 Japanese lines from Seed Audio 1.5. Each character was cast from four auditions. The winning audition then serves as the reference voice for every line of that character, which keeps the seven voices consistent from first line to last. Lines sit where the animation's mouths open: `mouths.mjs` reads every actor's mouth value per frame from the CPU stage (`check/stage.mjs`). English and Japanese subtitles are in `subs_en.srt` and `subs_ja.srt`.
- **Effects:** recorded sounds from the Epidemic Sound catalogue (rain recorded in Shibuya, fire, surf, snow, dog, punches, brush) plus generated Mirelo effects for the supernatural ones. Strikes, footsteps and paws are timed from the frame-exact tables in `score.py` (`A`, `B`, `STANCE`, wet and sprint prints).
- **Mix:** dialogue ducks the music. Action scenes keep effects 2 to 3 LU under the music. The master is −15 LUFS with true peak at −1.2 dBTP.

## Who checked it

Gemini 4 Neon agents, run through the Antigravity CLI (`neon.sh`), watched and listened to the media. They spotted the scenes, picked each audition and each line take against the character's reference voice, and chose library slices and effect takes. They reviewed the mixed film in 30-second blocks over three rounds. `reviews/` keeps every prompt and answer.

Third-round scores, out of 10, by block:

| Seconds | Music | Effects | Dialogue | Voice consistency | Mix |
|---|---|---|---|---|---|
| 0–30 | 7 | 4 | 6 | 9 | 6 |
| 30–60 | 6 | 5 | 5 | 9 | 5 |
| 60–90 | 8 | 6 | 7 | 9 | 7 |
| 90–120 | 6 | 6 | 7 | 9 | 7 |

A final fix pass came after round three and was not scored. It moved the watch ticks off the drum beats, kept one music cue per ending scene, let the sung lead drop back under the shouting and added a train under the bridge shot.

## Files

| Path | What it does |
|---|---|
| `script.py` | the 49 scripted lines: speaker, time, latest end, kana for the voice, subtitles, direction, room (`mix.py` drops one, for 48 in the film) |
| `mouths.mjs` | writes `data/heads.json`: mouth opening, screen position, head size and facing for every actor in all 7,200 frames |
| `hf.py` | runs a job list through the `higgsfield` CLI in parallel and downloads each result |
| `jobs/` | every generation: `cast` and `cast2`, `lines`, `fix` and `fix2` (rewritten lines and retakes), `music`, `sfx` and `sfx2`; `library.json` lists the catalogue sounds by id |
| `trim.py` | trims silence around each line take |
| `mix.py` | the whole mix: music edit, line placement, fight efforts, effects, ambience, ducking, limiter, stems, subtitles |
| `neon.sh` | one Neon agent on one folder: it gets the prompt and a private copy of the media |
| `data/` | mouth table, scene spotting, take picks, effect picks, beat phases, and the final placement of every sound |
| `reviews/` | prompts and answers from every Neon pass |

## Run it again

You need a Higgsfield account with credits and the `higgsfield` CLI. Neon review also needs the Antigravity CLI. You also need Python with `numpy scipy soundfile librosa`, ffmpeg, and this repo's `npm ci`. The original run used about 600 credits.

```bash
node sound/mouths.mjs
```

```bash
for j in cast cast2; do python3 sound/hf.py sound/jobs/$j.json 8; done
```

`cast2` is the recast of Yuji and Sukuna in deeper voices. Pick one audition per character and put its file name in `REF` in `script.py`. Then generate the lines, the retakes, the score and the effects:

```bash
for j in lines fix fix2 music sfx sfx2; do python3 sound/hf.py sound/jobs/$j.json 6; done
```

The ids in `jobs/library.json` are download-only. Fetch each one with Higgsfield's sound-effect download, save it as the `file` it names, and keep it out of git. The catalogue licence covers use in a video, not redistribution. Then trim the takes, mix, and put the result on the film:

```bash
python3 sound/trim.py
```

```bash
python3 sound/mix.py
```

```bash
ffmpeg -i build/Noroi.mp4 -i sound/build/mix.wav -i sound/subs_en.srt -i sound/subs_ja.srt -map 0:v -map 1:a -map 2:s -map 3:s -c:v copy -c:a aac -b:a 320k -c:s mov_text -metadata:s:s:0 language=eng -metadata:s:s:1 language=jpn build/Noroi_voiced.mp4
```

Set `NOROI_MEDIA` to keep the generated files in another folder; they go under its `gen/`. `FFMPEG` and `AGY` point at the binaries if they are not on `PATH`. With the original takes in place, `mix.py` rebuilds the shipped mix sample for sample.

## Notes

- Higgsfield's copyright filter refused two scripted lines and the vocal/band split of the sung chorus. The two lines were rewritten in original words, and the chorus lead is thinned in the mix instead (mid channel, 250 Hz–5 kHz).
- One line, Yuji's 行くぞ at 89.3 s, was cut: it fell on a close-up with a closed mouth.
- The picture is unchanged. Lines are placed on the mouth motion the animation already has; nothing is re-rendered.
