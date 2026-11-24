# khurik662 · Gallery

An interactive 3D portfolio. A guide walks down a gallery as you scroll and stops at each exhibit, turning right and then left to present the projects on the walls.

Built with plain [Three.js](https://threejs.org) (no build step). The character is made from primitives and animated in code, so there are no model files.

## Run locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Edit content

Everything is in [`js/content.js`](js/content.js): your name, contacts, résumé link, the projects (EN and RU texts), and the tech crystals in the final hall. To add an exhibit, append it to `PROJECTS` and add a z position to `EX_Z` in `js/main.js`.

## Controls

- Scroll, arrow keys, or Space to walk between exhibits
- Hover a frame to tilt it, click to open the exhibit
- Click the guide to say hi
- `?low` in the URL forces the light mode (no bloom or reflections)

## Deploy

Push to a repository named `<username>.github.io`, or enable GitHub Pages on any repository (Settings → Pages → Deploy from branch → `main` / root).
