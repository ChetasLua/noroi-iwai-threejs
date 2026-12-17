# 呪い / 祝い (Noroi / Iwai) in three.js

A two-minute *Jujutsu Kaisen* fan film where everything on screen is three.js and everything you hear is Python.
120 seconds, 60 fps, 7,200 frames, 70 shots, 160 BPM.

There are no models, textures, images, motion capture, samples or text-to-speech in here. The bodies, faces, hair, cloth, hands, hound, shrine, street, sea, snow and fights are all geometry and GLSL in `src/`. The song, the singing voice and every footstep come out of `score.py`, using only the standard library.

The whole film is a function of time. Ask for second 43.5 and you get the same frame every time, with the same cloth, the same hair and the same rain.

A second soundtrack lives in [`sound/`](sound/): a generated score, Japanese voices for all seven characters and recorded effects, made on Higgsfield and mixed to picture in Python. Only its recipe is here, not its audio.

## Play it

You need Node 22 or newer, Python 3.9 or newer, and a desktop browser with WebGL2.

```bash
npm ci
```

Make the soundtrack (about a minute):

```bash
npm run score
```

Build the pages:

```bash
npm run build
```

Open `build/Noroi.html` and click to play. Space pauses, the arrow keys jump two seconds. Smoothness depends on your GPU.

`build/Cast.html` is a turntable of the characters.

## Render the mp4

This also needs Google Chrome and ffmpeg. Chrome draws one frame at a time and encodes it, so the result is exact however slow the machine is.

```bash
WIDTH=1920 npm run movie
```

The film lands in `build/Noroi.mp4`. Leave out `WIDTH` for 4K. If Chrome or ffmpeg live somewhere unusual, set `CHROME` and `FFMPEG`.

A short piece, frames 5400 to 5670 (the second fight):

```bash
TAKE=fight WIDTH=1280 FIRST=5400 LAST=5670 npm run movie
```

That one is written to `lab/fight/Film.mp4`. Each take name can be used once.

On a headless Linux box with an NVIDIA card, Chrome only found the GPU with `--use-gl=angle --use-angle=gl-egl`. Put those flags in a small wrapper script and point `CHROME` at it.

## What is where

| Path | What it does |
|---|---|
| `src/sequence.js` | the film: which scene plays at which second |
| `src/duel.js` | both fights: strike tables, contacts, hit reactions, cameras |
| `src/motion.js` | wind-up, snap, spring, impact, overlap and hand-held camera curves |
| `src/body.js` `face.js` `roles/` | the rig, the faces and the seven characters |
| `src/tailor.js` `dynamics.js` `fiber.js` | clothes, cloth and hair |
| `src/canine.js` `quadruped.js` `gait.js` | the hound and its gallop |
| `src/wheel.js` `temple.js` `crossing.js` `world/` | the wheel, the shrine, the street and the other places |
| `src/shutter.js` `finish.js` `sumi.js` | motion blur, colour and ink |
| `score.py` | the song, the voice, the effects and the mix ([SONG.md](SONG.md) has the lyric and how the voice works) |
| `render.mjs` `print.mjs` | frame-exact capture and encoding |
| `check/` | tests that measure the poses: fists touch, feet stay planted, hands hold sleeves, sound cues match |
| `sound/` | the second soundtrack: dialogue script, generation jobs, mouth table, mixer and review record ([sound/README.md](sound/README.md)) |

## Tests

78 suites, no browser or GPU needed, about a quarter of an hour on one core:

```bash
npm test
```

Check that the soundtrack still lines up with the picture:

```bash
python3 -B score.py --verify
```

If you move a camera in a fight, run `node check/bakeSteps.mjs --write` and copy the new pans into `STANCE` in `score.py`. Footsteps are panned from where each boot lands on screen.

## Other takes on the same idea

- [noroi-iwai](https://github.com/ChetasLua/noroi-iwai): the first one, drawn in Python
- [noroi-iwai-shader-remake](https://github.com/ChetasLua/noroi-iwai-shader-remake): every frame from fragment shaders

Unofficial fan work. *Jujutsu Kaisen* and its characters are by Gege Akutami; this project is not made or endorsed by the author or the rights holders. Code: MIT.
