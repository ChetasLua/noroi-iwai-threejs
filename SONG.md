# Noroi / Iwai: Refrain — また明日 · See you tomorrow

An original song for a two-minute cut. The lyric turns on **呪い** (a curse) and **祝い** (a blessing or celebration). A small promise, *mata ashita*, is easy to sing at the start and almost impossible by the end. Four notes keep the promise: A–G–E–G. They fall out of glass in the first seconds, start the sung refrain, and come back above the last chord.

## Render

From the directory containing `score.py`, with Python 3.9+:

```sh
python3 -B score.py
python3 -B score.py --verify
```

No installation or audio inputs. The first command writes all three files. For the dry lead alone: `python3 -B score.py --audition`. Each is 120.000 seconds of 48 kHz, signed 16-bit PCM, with a common sample zero.

| File | Channels | Contents |
| --- | --- | --- |
| `build/Noroi.wav` | stereo | Picture mix: song with movement, weather, impacts and character sounds |
| `build/Music.wav` | stereo | Complete song including singing, independently mastered; no effects from the picture |
| `build/Voice.wav` | mono | Dry lead, including its own aspirated consonants. No harmonies, separate inhales, effects, delays, reverb or mastering |

For the film use **Noroi.wav** alone. These are alternative listening versions, not additive stems. The verifier checks the format, frame count, end fades, peak, RMS, DC bias and independent stereo channels. It tests each lead entrance, release and rest, compares eight picture-sound passages against the standalone song, and prints SHA-256 hashes. With the film source beside it, it also checks the watch, both duel charts, and timing constants for footsteps and close-ups.

## Lyric

The vocal is synthetic, not a recording or a text-to-speech reading. These are the intended words; the synthetic diction is stylized, particularly the quick consonants.

| Entrance | Japanese | English |
| --- | --- | --- |
| 0:04 | 呪い | A curse. |
| 0:06 | 風に揺れる　君の髪 | Your hair sways in the wind. |
| 0:15 | 手を振る君に　「また明日」 | You wave. I say, “See you tomorrow.” |
| 0:24 | 夜が落ちる　影が走る | Night falls. A shadow runs. |
| 0:30 | 声を聞かせて　ここにいるよ | Let me hear your voice. I'm here. |
| 0:39 | 走れ　走れ　まだ | Run, run… not yet. |
| 0:48 | 空の青が　遠くなる | The blue of the sky recedes. |
| 0:57 | 波の音　覚えてる　さよなら | I remember the sound of the waves. Goodbye. |
| 1:12 | 呪いをほどいて　祝いに変えて | Untie the curse. Turn it into a blessing. |
| 1:18 | 君の名前を　呼ぶよ　呼ぶよ | I'll call your name, call it again. |
| 1:24 | 朝が来るまで　もう一度 | Until morning comes, one more time. |
| 1:30 | 呪いをほどいて　祝いに変えて　呼ぶよ | Untie the curse. Turn it into a blessing. I'll call out. |
| 1:42 | 君の手が　あたたかい | Your hand is warm. |
| 1:48 | ただいま　おかえり | “I'm home.” “Welcome back.” |
| 1:54 | また明日 | See you tomorrow. |

## How the voice works

The music sounds a tone below the keys in the score: written B minor and D major become A minor and C major. At 160 BPM, one quarter is 18,000 samples, or **22½ frames at 60 fps**. Two bars of 4/4 take three seconds. There are exactly 800 audio samples per output frame. Audio events can fall between frames.

The 35 entries in `vocal_book` bind the melody to hand-written syllables. `MARKS` sets the pressure on each syllable, when the next one begins, and where two words separate. Those accents move *within* their lines; each line still occupies the original sample window. Listen to the difference between the first **また明日** at 20.550 s and its softer answer at 113.985 s.

`solo` generates a pressure pulse and aspiration together. A soft closure and a sharper, asymmetrical closure excite five resonators. The three lower bands move with the jaw and tongue. Mouth controls update every 192 samples (4 ms); phase, pressure and filter state continue sample by sample. A separate turbulence source gives the consonants their short releases. A quick tongue tap is different from the closed-lip hum, and a slur need not begin a new breath.

On long notes, pitch and loudness crest at different times. An occasional loss of support lets air out while the tone falls away: the last syllable of **さよなら** breaks at 65.231 s. The chorus layers two additional performances and a notated lower harmony around the lead. The cry in the rain is an independent wordless performance, only in the picture mix.

There are no recorded phonemes, TTS calls, models, sampled instruments, third-party sound packages or downloaded assets. The render uses Python's standard library and deterministic local noise sources. Only the verification mode reads sound files.

In the two stereo mixes the compressor follows both channels together. A 32-tap interpolation check looks between loud samples at quarter-sample intervals. If a peak would reconstruct too high, both channels dip together just around the transient. No delay is inserted. The verifier probes the exported PCM again at a lower search threshold. This is a local headroom test, not a certified true-peak measurement.

## Hearing the cut

| Time | What to listen for |
| --- | --- |
| 0–24 s | A low fifth, the glass motif, then two plucking positions and a felt hammer. Three friends have independent walking rhythms. A swat at 13.308 s precedes the comic reaction. The watch ticks at 19.125 s, audio sample 918,000. |
| 24–48 s | A low growl opens into a run. Fifteen wet paw contacts give way to an airborne gap and a catch at 37.535 s. An answering glass scatter lands at 38.633 s. The first exchange leaves only displaced air on the miss at 41.250 s. |
| 48–66 s | Pitches converge. A last steel overtone (56.690) dies into three uneven footfalls (57.182, 57.977, 58.702), then two overlapping breakers. Fingers touch the frame at 61.136, let go at 61.820; the glasses land in sand at 62.584 and rock back at 62.648. The chord at 63.000 is a memory of the glass. Flutter rises at 63.739. |
| 66–78 s | Raindrops thin as they hang in the air. Breath catches twice, then opens into the cry at 70.041 s. The refrain begins just ahead of the 72 s downbeat. |
| 78–102 s | Guitars answer the bass, embers tick over the drums, and the second exchange accelerates. The 91.875 s miss has no impact. The backbeat drops out for the close-up at 96 s and the last collision at 98.250 s. Two boots settle on the powder at 99.355 and 99.468. A leftward rush of ink carries over the wool and snow at 100.452 when the knee seats. |
| 102–120 s | Sleeves pull taut; the knee comes off the snow at 104.590, the rear toe leaves at 104.749 and the shoe settles at 105.525. Two shutter sounds mark the group portrait. A held breath and soft cheek contact at 110.812 s sit between the homecoming lines. The high motif comes back as the returning wing crosses the title. |
