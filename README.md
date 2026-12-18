# William Heng's portfolio

Storyboards and illustrations by William Heng: https://www.williamheng.ca

Plain HTML, CSS and JavaScript. There is no build step.

## Run it locally

From this folder, run `python3 -m http.server 8000` (on Windows, `py -m http.server 8000`) and open http://localhost:8000.

## Publish

GitHub Pages publishes the `main` branch. `_config.yml` keeps `legacy/` and `tools/` off the website. Keep `CNAME`, which holds the custom domain.

## Add artwork

Needs [Node.js](https://nodejs.org). Run `npm install` once inside `tools/`.

- **Illustration:** add a line to `tools/artwork.mjs`, run `node artwork.mjs`, then copy an entry in `illustrations/index.html`.
- **Storyboard:** run `node boards.mjs` with a Toon Boom PDF or page images (usage is at the top of the file). Add a list of frames to `assets/data/`, then copy a folder in `storyboards/`.

`legacy/` holds the previous website and the original artwork files.
