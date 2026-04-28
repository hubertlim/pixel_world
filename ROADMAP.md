# Pixel World Roadmap

## Same-Day Community Milestones

These are the highest-impact improvements for making the project more fun, shareable, and attractive to new contributors.

- Shareable scenario URLs with seed support.
- Event ticker for births, deaths, hunts, starvation, mutations, and extinctions.
- More starter scenarios: Snake Invasion, Food Collapse, Island Survival, Frog Boom.
- Export current world as screenshot.
- Mobile access to overlays, behavior cards, and inspector details.
- Family tree view for selected lineages.
- Named save slots and scenario gallery.

## Path 1: Ecology Simulator

Build a professional ecology sandbox before adding higher-level agents.

### Implemented Path 1 Foundation

- Canvas-rendered grid world.
- Creature layer: frogs and snakes.
- Terrain layer: land, water, rock.
- Resource layer: food growth, spread, and consumption.
- Rules loop: lifespan, movement, reproduction, predator hunting, energy, starvation.
- Simulation controls: pause, speed, brush size, and seeded scenario.
- Inspector panel for cell and creature diagnostics.
- Chart panel for frogs, snakes, and food history.
- Heatmap overlays for population, danger, food, and habitat.
- Browser-side save/load with JSON export/import.
- Client-side only architecture. No server database.

### Remaining Polish

- Species rule editor for lifespan, speed, diet, reproduction, and terrain preference.
- Full replay log from seed and user actions.
- Named save slots instead of a single browser save.
- More chart series: births, deaths, kills, starvation, extinctions.
- Additional terrain/resource types: fertility, moisture, poison, shelter, decay.
- Module split once the engine/API boundaries settle.

### Completion Gate

Path 1 is functionally complete when a user can create a scenario, run it, pause it, inspect why it behaved that way, save it locally, export it, reload it, and compare outcomes visually. The current app reaches that gate except for full replay-log determinism.

## Path 2: Agent Sandbox

Path 2 has started. The simulator now reuses the ecology engine, but treats creatures as individual agents.

### Implemented Path 2 Foundation

- Per-agent goals: forage, hide, mate, hunt, and patrol.
- Per-agent short-term memory: food, danger, and kill events.
- Per-agent home cells and territory overlay.
- Generations and parent lineage.
- Inherited traits with mutation: speed, sense, boldness, fertility, and metabolism.
- Inspector exposes agent state instead of only cell state.
- Save/load/export/import includes agent state on the user side.
- Editable browser-stored behavior cards for species priorities.
- Behavior card weights influence food-seeking, safety, mating, territory, and hunting.

### Next Path 2 Milestones

- Lineage-specific behavior cards that override species defaults.
- Relationship memory: avoid a predator lineage, prefer a mate lineage, follow relatives.
- Inventory and needs: carried food, venom, eggs, shelter use.
- Territory competition: agents defend, abandon, or expand home ranges.
- Event log and replay: birth, death, kill, mutation, migration, extinction.
- Named lineages and family tree view.
- Multi-species behavior templates created by the user.
