# khurik662 · Gallery

An interactive 3D portfolio. A guide walks down a gallery as you scroll and stops at each exhibit, turning right and then left to present the projects on the walls.

Built with plain [Three.js](https://threejs.org) (no build step). The character is made from primitives and animated in code, so there are no model files.

## Exhibits

| # | Project | What it is | Code |
|---|---|---|---|
| 1 | CTPS | Till, stock and shifts for PlayStation clubs (TypeScript, React, Fastify, SQLite) | [ctps-showcase](https://github.com/khurik662/ctps-showcase) |
| 2 | eTaklif | Phone-first builder for Uzbek celebration invitations (TypeScript, React). Opening soon | not public yet |
| 3 | Navbatsiz | Order food without the queue (Django, Next.js, Expo). Team project | private · [site](https://navbatsiz.app) |
| 4 | Dasturxon | 3D banquet table builder (TypeScript, Next.js, Three.js, PostgreSQL) | private |
| 5 | Boutique | Till, stock and shifts for clothing stores (TypeScript, Next.js, PostgreSQL) | private |
| 6 | Coworking CRM | Seats, passes and a till for coworking spaces (TypeScript, Fastify, SQLite, React). In development | private |
| 7 | ClipMaker | Music clips from songs and backgrounds with Python, FFmpeg and OpenCV | private |
| 8 | VideoShuffle | Desktop program that cuts videos into pieces and shuffles them (Python, PySide6, FFmpeg) | private |
| 9 | ClipInsert | Inserts one clip into many films without re-encoding them (Python, FFmpeg) | private |
| 10 | EmoDet | Facial expression detection with Python, Flask, OpenCV and DeepFace | [emodet](https://github.com/khurik662/emodet) |
| 11 | Cars | Angular car-rental web app | [cars](https://github.com/khurik662/cars) · [live demo](https://khurik662.github.io/cars/) |
| 12 | English Exercises | Telegram bot with exercises, points and badges (Python, SQLite) | private |
| 13 | Grammar Bot | Grammar tests with AI questions and a web dashboard (Python, Claude API, Flask) | private |
| 14 | Navigate Bot | Assignments for an English class (Python, aiogram). Early version | private |
| 15 | SIUT Bot | University assistant in Telegram (Python). Study project | private |
| 16 | First works | Quiz pages, a calculator, Django Products and Online TV. Study projects | private |

## Run locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Edit content

Everything is in [`js/content.js`](js/content.js): your name, contacts, résumé link, the projects (EN and RU texts), and the tech crystals in the final hall. To add an exhibit, add it to `PROJECTS`: the hall grows by itself. Alternate `side` between `1` and `-1` so the exhibits switch walls. Set `repo: null` for a project whose code is not public. Wall images are shown at 16:9.

## Controls

- Scroll, arrow keys, or Space to walk between exhibits
- Hover a frame to tilt it, click to open the exhibit
- Click the guide to say hi
- `?low` in the URL forces the light mode (no bloom or reflections)

## Deploy

Push to a repository named `<username>.github.io`, or enable GitHub Pages on any repository (Settings → Pages → Deploy from branch → `main` / root).

## License

[MIT](LICENSE)
