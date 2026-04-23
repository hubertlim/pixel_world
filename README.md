# Pixel World

Pixel World is a browser-based pixel-art ecosystem sandbox where frogs, snakes, food, terrain, memory, traits, and behavior tuning all play out in real time on a full-screen grid.

GitHub Pages URL: [hubertlim.github.io/pixel_world](https://hubertlim.github.io/pixel_world/)

## Why This Repo Is Interesting

- It mixes toy-sandbox immediacy with simulation systems: ecology, predators, food growth, inheritance, memory, and live behavior tuning.
- The whole experience stays client-side. Saves, exports, imports, charts, overlays, and agent state all run in the browser.
- The project already has a clear evolution path from ecology simulator into agent sandbox, which makes it easy for contributors to understand where it is headed.

## Current Highlights

- Full-viewport pixel world rendered on canvas.
- Terrain painting for land, water, and rock.
- Frog and snake populations with energy, aging, reproduction, and hunting.
- Agent traits with inheritance and mutation.
- Short-term memory, goals, lineage, and home territory tracking.
- Live behavior cards for frog and snake priorities.
- Population history chart plus population, danger, food, habitat, and territory overlays.
- Browser save/load with JSON export and import.
- Retro CRT presentation layer and compact in-world control panels.

## Controls

| Input | Action |
| --- | --- |
| `1` | Frog tool |
| `2` | Snake tool |
| `3` | Water tool |
| `4` | Rock tool |
| `5` | Land tool |
| `6` | Food tool |
| `I` | Inspect tool |
| `Space` | Pause or resume |
| Left click | Paint, place, or inspect |
| Right click | Remove creature or erase terrain |

## Run Locally

This repo is currently documented as Docker-first:

```sh
docker compose up --build web
```

Then open [http://localhost:5173](http://localhost:5173).

## GitHub Pages Deployment

This repo now includes a GitHub Pages workflow that builds the Vite app and deploys `dist/` on every push to `main`.

Expected public URL:

```txt
https://hubertlim.github.io/pixel_world/
```

To enable it on GitHub:

1. Open the repository settings.
2. Go to `Pages`.
3. Set the build source to `GitHub Actions`.
4. Push to `main` or run the workflow manually.

## Project Structure

```txt
src/main.ts      simulation logic and UI wiring
src/styles.css   visual identity and layout
index.html       app shell
ROADMAP.md       planned direction for Path 1 and Path 2
```

## Roadmap

The project roadmap lives in [ROADMAP.md](./ROADMAP.md) and is split into:

- Path 1: ecology sandbox completeness and replayability.
- Path 2: richer agent behavior, lineage, relationships, and territory systems.

## Contributing

Contributions are welcome, especially around:

- simulation balance and emergent behavior
- UI readability on smaller screens
- replayability and scenario design
- code organization as the simulation engine grows
- documentation, examples, and issue triage

Start with [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a PR.

## Tech Stack

- TypeScript
- Vite
- HTML Canvas
- Docker for local containerized development
- GitHub Actions for CI and Pages deployment
