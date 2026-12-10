# vijaychamakuri.github.io

My personal site: a desk at 2 a.m., built as an interactive 3D room.

Click around the desk to explore. The terminal takes commands, the server rack runs a live Raft cluster you can break, the timing screen shows benchmark results, and the window shows the current weather in San Francisco. Every object is built in code, with no 3D model files.

If you'd rather skip the room, there's a [plain page](https://vijaychamakuri.github.io/plain/).

## Stack

- [three.js](https://threejs.org) for the room, with bloom and ACES tone mapping
- [GSAP](https://gsap.com) for camera moves
- [Vite](https://vite.dev) for the build, vanilla JavaScript modules
- [Open-Meteo](https://open-meteo.com) for weather and the [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) for the race calendar

Phones get a lighter scene, and `prefers-reduced-motion` is respected.

## Run it

```sh
npm install
npm run dev
```

`npm run build` writes the site to `dist/`. Pushes to `main` deploy to GitHub Pages.
