# Zen Power videos

Short vertical videos for Zen Power water level controllers, by Zenar Solutions.

- `videos/` finished videos, one folder each
- `index.html`, `film.js` the text, timing and camera moves of video 001
- `film-scene.js`, `extras.js`, `assets/` the 3D house, water and product panel
- `voice/` voiceover lines; `work/voice.py` makes them (Kokoro, free, runs locally)
- `work/mix.py` mixes voice, music and effects (effects come from the HyperFrames plugin)
- `work/render.cjs` renders frames: `node work/render.cjs work/frames all 0 1`, then join them with FFmpeg
- `work/mk.py` rebuilds `film-scene.js` from `assets/scene.js`
