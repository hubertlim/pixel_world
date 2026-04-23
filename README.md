# Pixel World

A Docker-first simulator sandbox SPA where the full browser viewport is a pixel-art game-world grid.

The current version is moving from ecology simulator into agent sandbox:

- A canvas-rendered static grid that fills the visible browser area.
- A hotbar-style tool selector for frogs, snakes, water, rock, land, food, and inspection.
- Left click to use the selected tool.
- Right click to kill a creature or erase terrain.
- Frogs use energy, eat food, prefer water, avoid snakes, mature, and reproduce when local conditions allow it.
- Snakes use energy, live longer, move faster, hunt nearby frogs, and reproduce only after a successful kill.
- Water acts as frog habitat and blocks snakes.
- Rock blocks all creature movement.
- Food grows and spreads near water.
- Pause/resume, speed controls, brush sizes, and a seeded pond scenario.
- Inspector panel for cells and creatures.
- Agent details: goal, generation, parents, home cell, traits, and short-term memory.
- Inherited and mutated traits: speed, sense, boldness, fertility, and metabolism.
- Simple goals: forage, hide, mate, hunt, and patrol.
- Simple memory: remembered food, danger, and kills.
- Territory/home overlay for seeing where agents originated.
- Editable behavior cards for frogs and snakes.
- Behavior cards tune food, safety, mating, home, and hunting priorities live.
- History chart for frogs, snakes, and food.
- Heatmap overlays for population, danger, food, habitat, and territory.
- Browser-side save/load plus JSON export/import. No database is used.
- A tiny status HUD for world time, frog population, snake population, births, deaths, predator kills, food, and visible grid size.

## Tools

- `1`: frog
- `2`: snake
- `3`: water
- `4`: rock
- `5`: land
- `6`: food
- `I`: inspector
- `Space`: pause/resume

## Direction

Path 1 is now the ecological substrate: terrain, resources, food, energy, predator/prey rules, charts, overlays, and local persistence.

Path 2 starts here: creatures are no longer just species pixels. They are agents with individual state, inherited traits, goals, memory, lineage, home territory, and editable behavior cards that let users define what a species prioritizes without changing code.

## Run

Use Docker only:

```sh
docker compose up --build web
```

Then open:

```txt
http://localhost:5173
```

## Verify

Build the SPA inside Docker:

```sh
docker compose run --rm web npm run build
```
