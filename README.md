# Stride & Strength

A personal fitness planner with a weekly training schedule, exercise form demos, a voice-guided walking timer, nutrition tools, and progress tracking.

## Open the app

[Open Stride & Strength on GitHub Pages](https://maisha-crypto.github.io/stride-strength/).

## Run locally

Serve the `dist` folder over HTTP. With Python 3 installed, run this from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Workout, meal, and progress logs are stored in the browser.

## Exercise media

The app credits each form video in its exercise guide. The [StrengthLog demonstrations](https://www.strengthlog.com/exercise-directory/) are used under its attribution terms for non-commercial projects. The app also includes a [public-domain plank demonstration](https://www.dvidshub.net/video/640237/plank) and embeds demos from NASM and OPEX Fitness. The original gym guide is included at `dist/gym-guide.png`.
