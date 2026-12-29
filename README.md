# khurik662 · Gallery

An interactive 3D portfolio. A guide walks down a gallery as you scroll and stops at each exhibit, turning right and then left to present the projects on the walls.

Built with plain [Three.js](https://threejs.org) (no build step). The character is made from primitives and animated in code, so there are no model files.

## Exhibits

| # | Project | What it is | Code |
|---|---|---|---|
| 1 | CTPS | Till, stock and shifts for PlayStation clubs (TypeScript, React, Fastify, SQLite) | [ctps-showcase](https://github.com/khurik662/ctps-showcase) |
| 2 | eTaklif | Phone-first builder for Uzbek celebration invitations (TypeScript, React). Opening soon | not public yet |
| 3 | Cars | Angular car-rental web app | [cars](https://github.com/khurik662/cars) · [live demo](https://khurik662.github.io/cars/) |
| 4 | EmoDet | Facial expression detection with Python, Flask, OpenCV and DeepFace | [emodet](https://github.com/khurik662/emodet) |
| 5 | ClipMaker | Music clips from songs and backgrounds with Python, FFmpeg and OpenCV | private |
| 6 | VideoShuffle | Desktop program that cuts videos into pieces and shuffles them (Python, PySide6, FFmpeg) | private |
| 7 | ClipInsert | Inserts one clip into many films without re-encoding them (Python, FFmpeg) | private |

## Run locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Edit content

Everything is in [`js/content.js`](js/content.js): your name, contacts, résumé link, the projects (EN and RU texts), and the tech crystals in the final hall. To add an exhibit, add it to `PROJECTS`, give it a z position in `EX_Z` in `js/main.js` (exhibits sit 16 units apart), and move `FINAL_Z` and `END_Z` back by the same amount. Alternate `side` between `1` and `-1` so the exhibits switch walls. Set `repo: null` for a project whose code is not public. Wall images are shown at 16:9.

## Controls

- Scroll, arrow keys, or Space to walk between exhibits
- Hover a frame to tilt it, click to open the exhibit
- Click the guide to say hi
- `?low` in the URL forces the light mode (no bloom or reflections)

## Deploy

Push to a repository named `<username>.github.io`, or enable GitHub Pages on any repository (Settings → Pages → Deploy from branch → `main` / root).

## License

[MIT](LICENSE)
