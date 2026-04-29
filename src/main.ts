import "./styles.css";

type Species = "frog" | "snake";
type Terrain = "land" | "water" | "rock";
type Tool = Species | Terrain | "food" | "inspect";
type Overlay = "none" | "population" | "danger" | "food" | "habitat" | "territory";
type Goal = "forage" | "hide" | "mate" | "hunt" | "patrol";
type BehaviorKey = "food" | "safety" | "mating" | "territory" | "hunting";

type BehaviorCard = Record<BehaviorKey, number>;

type Traits = {
  speed: number;
  sense: number;
  boldness: number;
  fertility: number;
  metabolism: number;
};

type Memory = {
  lastFood?: { x: number; y: number; time: number };
  lastDanger?: { x: number; y: number; time: number };
  lastKill?: { x: number; y: number; time: number };
};

type Creature = {
  id: number;
  species: Species;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  bornAtSecond: number;
  lastReproducedAtSecond: number;
  energy: number;
  generation: number;
  parentIds: number[];
  traits: Traits;
  memory: Memory;
  goal: Goal;
};

type Grid = {
  columns: number;
  rows: number;
  cellSize: number;
};

type WorldStats = {
  frogBirths: number;
  frogDeaths: number;
  snakeBirths: number;
  snakeDeaths: number;
  snakeKills: number;
  starvationDeaths: number;
};

type HistorySample = {
  time: number;
  frogs: number;
  snakes: number;
  food: number;
  deaths: number;
};

type SavedWorld = {
  version: number;
  elapsedSeconds: number;
  nextCreatureId: number;
  rngState: number;
  creatures: Creature[];
  terrain: Array<[string, Terrain]>;
  food: Array<[string, number]>;
  stats: WorldStats;
  history: HistorySample[];
  behaviorCards?: Record<Species, BehaviorCard>;
};

const canvas = requiredElement<HTMLCanvasElement>("#world");
const app = requiredElement<HTMLElement>("#app");
const chartCanvas = requiredElement<HTMLCanvasElement>("#history-chart");
const worldTime = requiredElement<HTMLSpanElement>("#world-time");
const frogCount = requiredElement<HTMLSpanElement>("#frog-count");
const snakeCount = requiredElement<HTMLSpanElement>("#snake-count");
const birthCount = requiredElement<HTMLSpanElement>("#birth-count");
const deathCount = requiredElement<HTMLSpanElement>("#death-count");
const killCount = requiredElement<HTMLSpanElement>("#kill-count");
const terrainCount = requiredElement<HTMLSpanElement>("#terrain-count");
const gridSize = requiredElement<HTMLSpanElement>("#grid-size");
const pauseToggle = requiredElement<HTMLButtonElement>("#pause-toggle");
const pauseIcon = requiredElement<HTMLSpanElement>("#pause-icon");
const crtToggle = requiredElement<HTMLButtonElement>("#crt-toggle");
const brushSizeLabel = requiredElement<HTMLSpanElement>("#brush-size-label");
const inspectorTitle = requiredElement<HTMLHeadingElement>("#inspector-title");
const inspectorBody = requiredElement<HTMLDivElement>("#inspector-body");
const behaviorSpeciesButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-behavior-species]")];
const behaviorInputs = [...document.querySelectorAll<HTMLInputElement>("[data-behavior]")];
const behaviorValues = [...document.querySelectorAll<HTMLSpanElement>("[data-behavior-value]")];
const importInput = requiredElement<HTMLInputElement>("#import-input");
const toolButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-tool]")];
const speedButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-speed]")];
const brushButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-brush]")];
const overlayButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-overlay]")];
const actionButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-action]")];
const context = requiredCanvasContext(canvas);
const chartContext = requiredCanvasContext(chartCanvas);

const CELL_SIZE = 10;
const STEP_MS = 1000;
const FROG_LIFESPAN_SECONDS = 28;
const FROG_MATURE_SECONDS = 4;
const FROG_REPRODUCTION_COOLDOWN_SECONDS = 6;
const FROG_BIRTH_COUNT = 2;
const FROG_START_ENERGY = 14;
const FROG_MAX_ENERGY = 24;
const FROG_REPRODUCTION_ENERGY = 12;
const SNAKE_LIFESPAN_SECONDS = 65;
const SNAKE_STEPS_PER_TICK = 2;
const SNAKE_VISION_RADIUS = 9;
const SNAKE_START_ENERGY = 24;
const SNAKE_MAX_ENERGY = 38;
const MEMORY_TTL_SECONDS = 18;
const FOOD_MAX = 10;
const HISTORY_LIMIT = 90;
const DEFAULT_RNG_SEED = 123456789;
const LOCAL_SAVE_KEY = "pixel-world:path2:autosave";
const BEHAVIOR_CARD_KEY = "pixel-world:path2:behavior-cards";
const CRT_EFFECT_KEY = "pixel-world:crt-enabled";
const MAX_FROGS = 900;
const MAX_SNAKES = 160;
const FROG_COLOR = "#79d86f";
const FROG_OLD_COLOR = "#315f37";
const SNAKE_COLOR = "#d94a4a";
const SNAKE_OLD_COLOR = "#6f2428";
const FOOD_COLOR = "#e1c85d";
const TERRAIN_COLORS: Record<Terrain, string> = {
  land: "#0f1a17",
  water: "#133a58",
  rock: "#3a4146",
};
const DEFAULT_BEHAVIOR_CARDS: Record<Species, BehaviorCard> = {
  frog: {
    food: 1.2,
    safety: 1.4,
    mating: 1,
    territory: 0.45,
    hunting: 0,
  },
  snake: {
    food: 0,
    safety: 0.55,
    mating: 0.35,
    territory: 0.65,
    hunting: 1.45,
  },
};
const movementDirections = [
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 1 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];

let grid: Grid = { columns: 0, rows: 0, cellSize: CELL_SIZE };
let nextCreatureId = 1;
let elapsedSeconds = 0;
let selectedTool: Tool = "frog";
let selectedOverlay: Overlay = "none";
let selectedBehaviorSpecies: Species = "frog";
let selectedCell: { x: number; y: number } | null = null;
let isPaused = false;
let isCrtEnabled = localStorage.getItem(CRT_EFFECT_KEY) === "true";
let speedMultiplier = 1;
let brushSize = 1;
let rngState = DEFAULT_RNG_SEED;
let creatures = new Map<string, Creature>();
let terrain = new Map<string, Terrain>();
let food = new Map<string, number>();
let history: HistorySample[] = [];
let behaviorCards: Record<Species, BehaviorCard> = cloneBehaviorCards(DEFAULT_BEHAVIOR_CARDS);
let stats: WorldStats = {
  frogBirths: 0,
  frogDeaths: 0,
  snakeBirths: 0,
  snakeDeaths: 0,
  snakeKills: 0,
  starvationDeaths: 0,
};

function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Pixel World could not find ${selector}.`);
  }

  return element;
}

function requiredCanvasContext(target: HTMLCanvasElement): CanvasRenderingContext2D {
  const renderingContext = target.getContext("2d", { alpha: false });

  if (!renderingContext) {
    throw new Error("Pixel World requires a 2D canvas context.");
  }

  return renderingContext;
}

function keyFor(x: number, y: number): string {
  return `${x}:${y}`;
}

function parseKey(position: string): { x: number; y: number } {
  const [x, y] = position.split(":").map(Number);
  return { x, y };
}

function random(): number {
  rngState = (1664525 * rngState + 1013904223) >>> 0;
  return rngState / 4294967296;
}

function normalizeSeed(seed: number | string | null): number {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return seed >>> 0 || DEFAULT_RNG_SEED;
  }

  if (!seed) {
    return DEFAULT_RNG_SEED;
  }

  const numericSeed = Number(seed);

  if (Number.isFinite(numericSeed)) {
    return numericSeed >>> 0 || DEFAULT_RNG_SEED;
  }

  let hashedSeed = 2166136261;

  for (const character of String(seed)) {
    hashedSeed ^= character.charCodeAt(0);
    hashedSeed = Math.imul(hashedSeed, 16777619);
  }

  return hashedSeed >>> 0 || DEFAULT_RNG_SEED;
}

function createShareSeed(): number {
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  return randomBuffer[0] || normalizeSeed(Date.now());
}

function cloneBehaviorCards(cards: Record<Species, BehaviorCard>): Record<Species, BehaviorCard> {
  return {
    frog: { ...cards.frog },
    snake: { ...cards.snake },
  };
}

function behaviorCardFor(species: Species): BehaviorCard {
  return behaviorCards[species];
}

function resizeCanvas(): void {
  const pixelRatio = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * pixelRatio);
  canvas.height = Math.floor(height * pixelRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  grid = {
    columns: Math.ceil(width / CELL_SIZE),
    rows: Math.ceil(height / CELL_SIZE),
    cellSize: CELL_SIZE,
  };

  removeOffscreenState();
  render();
}

function removeOffscreenState(): void {
  creatures = new Map(
    [...creatures].filter(([, creature]) => creature.x < grid.columns && creature.y < grid.rows),
  );
  terrain = new Map(
    [...terrain].filter(([position, value]) => {
      const { x, y } = parseKey(position);
      return value !== "land" && x < grid.columns && y < grid.rows;
    }),
  );
  food = new Map(
    [...food].filter(([position, value]) => {
      const { x, y } = parseKey(position);
      return value > 0 && x < grid.columns && y < grid.rows;
    }),
  );
}

function drawBackground(): void {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  context.fillStyle = "#0b0f12";
  context.fillRect(0, 0, width, height);

  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#0d1513");
  gradient.addColorStop(0.48, "#10141a");
  gradient.addColorStop(1, "#17170f");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function drawTerrain(): void {
  for (const [position, value] of terrain) {
    const { x, y } = parseKey(position);
    context.fillStyle = TERRAIN_COLORS[value];
    context.fillRect(x * grid.cellSize, y * grid.cellSize, grid.cellSize, grid.cellSize);

    if (value === "water") {
      context.fillStyle = "rgba(255, 255, 255, 0.12)";
      context.fillRect(x * grid.cellSize + 2, y * grid.cellSize + 2, grid.cellSize - 4, 1);
    }
  }
}

function drawFood(): void {
  for (const [position, amount] of food) {
    const { x, y } = parseKey(position);
    const inset = Math.max(2, 5 - Math.floor(amount / 3));

    context.fillStyle = FOOD_COLOR;
    context.globalAlpha = 0.35 + Math.min(amount / FOOD_MAX, 1) * 0.55;
    context.fillRect(
      x * grid.cellSize + inset,
      y * grid.cellSize + inset,
      grid.cellSize - inset * 2,
      grid.cellSize - inset * 2,
    );
    context.globalAlpha = 1;
  }
}

function drawOverlay(): void {
  if (selectedOverlay === "none") {
    return;
  }

  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      const value = overlayValue(x, y);

      if (value <= 0) {
        continue;
      }

      context.fillStyle = overlayColor(value);
      context.fillRect(x * grid.cellSize, y * grid.cellSize, grid.cellSize, grid.cellSize);
    }
  }
}

function overlayValue(x: number, y: number): number {
  if (selectedOverlay === "food") {
    return (food.get(keyFor(x, y)) ?? 0) / FOOD_MAX;
  }

  if (selectedOverlay === "habitat") {
    return terrainAt(x, y) === "water" ? 0.5 : terrainAt(x, y) === "rock" ? 0.8 : 0;
  }

  if (selectedOverlay === "danger") {
    return Math.min(countNearby(x, y, "snake", 3) / 4, 1);
  }

  if (selectedOverlay === "territory") {
    return Math.min(countNearbyHome(x, y, 6) / 4, 1);
  }

  return Math.min(countNearby(x, y, "frog", 2) / 5 + countNearby(x, y, "snake", 2) / 5, 1);
}

function overlayColor(value: number): string {
  const alpha = 0.12 + Math.min(value, 1) * 0.34;

  if (selectedOverlay === "danger") {
    return `rgba(217, 74, 74, ${alpha})`;
  }

  if (selectedOverlay === "food") {
    return `rgba(225, 200, 93, ${alpha})`;
  }

  if (selectedOverlay === "habitat") {
    return `rgba(45, 143, 215, ${alpha})`;
  }

  if (selectedOverlay === "territory") {
    return `rgba(220, 166, 73, ${alpha})`;
  }

  return `rgba(121, 216, 111, ${alpha})`;
}

function drawGrid(): void {
  context.strokeStyle = "rgba(167, 191, 154, 0.16)";
  context.lineWidth = 1;
  context.beginPath();

  for (let x = 0; x <= grid.columns; x += 1) {
    const lineX = x * grid.cellSize + 0.5;
    context.moveTo(lineX, 0);
    context.lineTo(lineX, canvas.clientHeight);
  }

  for (let y = 0; y <= grid.rows; y += 1) {
    const lineY = y * grid.cellSize + 0.5;
    context.moveTo(0, lineY);
    context.lineTo(canvas.clientWidth, lineY);
  }

  context.stroke();
}

function drawCreatures(): void {
  for (const creature of creatures.values()) {
    const age = elapsedSeconds - creature.bornAtSecond;
    const lifespan = creature.species === "frog" ? FROG_LIFESPAN_SECONDS : SNAKE_LIFESPAN_SECONDS;
    const ageRatio = Math.min(age / lifespan, 1);
    const energyRatio =
      creature.energy / (creature.species === "frog" ? FROG_MAX_ENERGY : SNAKE_MAX_ENERGY);
    const x = creature.x * grid.cellSize;
    const y = creature.y * grid.cellSize;
    const inset = creature.species === "frog" ? 2 : 1;
    const color =
      creature.species === "frog"
        ? mixHexColors(FROG_COLOR, FROG_OLD_COLOR, ageRatio)
        : mixHexColors(SNAKE_COLOR, SNAKE_OLD_COLOR, ageRatio);

    context.fillStyle = "rgba(0, 0, 0, 0.34)";
    context.fillRect(x + 3, y + 3, grid.cellSize - 3, grid.cellSize - 3);
    context.fillStyle = color;
    context.fillRect(x + inset, y + inset, grid.cellSize - inset * 2, grid.cellSize - inset * 2);
    context.fillStyle = `rgba(255, 255, 255, ${0.18 + energyRatio * 0.32})`;
    context.fillRect(x + inset, y + inset, grid.cellSize - inset * 2, 2);

    if (creature.species === "snake") {
      context.fillStyle = "rgba(30, 8, 10, 0.7)";
      context.fillRect(x + grid.cellSize - 4, y + 3, 2, 2);
    }

    if (selectedOverlay === "territory") {
      context.fillStyle = "rgba(255, 255, 255, 0.42)";
      context.fillRect(x + 3, y + grid.cellSize - 4, 4, 1);
    }
  }
}

function drawSelection(): void {
  if (!selectedCell) {
    return;
  }

  context.strokeStyle = "rgba(232, 240, 227, 0.9)";
  context.lineWidth = 2;
  context.strokeRect(
    selectedCell.x * grid.cellSize + 1,
    selectedCell.y * grid.cellSize + 1,
    grid.cellSize - 2,
    grid.cellSize - 2,
  );
}

function updateHud(): void {
  const frogs = creaturesBySpecies("frog");
  const snakes = creaturesBySpecies("snake");
  const totalFood = Math.round([...food.values()].reduce((sum, value) => sum + value, 0));

  worldTime.textContent = `Time ${elapsedSeconds}s`;
  frogCount.textContent = `Frogs ${frogs.length}`;
  snakeCount.textContent = `Snakes ${snakes.length}`;
  birthCount.textContent = `Born ${stats.frogBirths + stats.snakeBirths}`;
  deathCount.textContent = `Died ${stats.frogDeaths + stats.snakeDeaths}`;
  killCount.textContent = `Kills ${stats.snakeKills}`;
  terrainCount.textContent = `Food ${totalFood}`;
  gridSize.textContent = `Grid ${grid.columns} x ${grid.rows}`;
}

function render(): void {
  drawBackground();
  drawTerrain();
  drawFood();
  drawOverlay();
  drawGrid();
  drawCreatures();
  drawSelection();
  updateHud();
  updateInspector();
  drawHistoryChart();
}

function getCellFromPointer(event: PointerEvent): { x: number; y: number } {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: Math.floor((event.clientX - bounds.left) / grid.cellSize),
    y: Math.floor((event.clientY - bounds.top) / grid.cellSize),
  };
}

function isInsideWorld(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < grid.columns && y < grid.rows;
}

function terrainAt(x: number, y: number): Terrain {
  return terrain.get(keyFor(x, y)) ?? "land";
}

function isEmptyCell(species: Species, x: number, y: number): boolean {
  return canCreatureEnter(species, x, y) && !creatures.has(keyFor(x, y));
}

function canCreatureEnter(species: Species, x: number, y: number): boolean {
  if (!isInsideWorld(x, y)) {
    return false;
  }

  return canCreatureUseTerrain(species, terrainAt(x, y));
}

function canCreatureUseTerrain(species: Species, cellTerrain: Terrain): boolean {
  if (cellTerrain === "rock") {
    return false;
  }

  if (species === "snake" && cellTerrain === "water") {
    return false;
  }

  return true;
}

function spawnCreature(species: Species, x: number, y: number): Creature | null {
  if (!isEmptyCell(species, x, y)) {
    return null;
  }

  if (species === "frog" && creaturesBySpecies("frog").length >= MAX_FROGS) {
    return null;
  }

  if (species === "snake" && creaturesBySpecies("snake").length >= MAX_SNAKES) {
    return null;
  }

  const creature = createCreature(species, x, y);
  creatures.set(keyFor(x, y), creature);
  return creature;
}

function createCreature(species: Species, x: number, y: number, parents: Creature[] = []): Creature {
  const inheritedTraits = createTraits(species, parents);
  const initialGoal: Goal = species === "frog" ? "forage" : "patrol";
  const creature = {
    id: nextCreatureId,
    species,
    x,
    y,
    homeX: x,
    homeY: y,
    bornAtSecond: elapsedSeconds,
    lastReproducedAtSecond: -Infinity,
    energy: species === "frog" ? FROG_START_ENERGY : SNAKE_START_ENERGY,
    generation: parents.length > 0 ? Math.max(...parents.map((parent) => parent.generation)) + 1 : 0,
    parentIds: parents.map((parent) => parent.id),
    traits: inheritedTraits,
    memory: {},
    goal: initialGoal,
  };

  nextCreatureId += 1;

  if (species === "frog") {
    stats.frogBirths += 1;
  } else {
    stats.snakeBirths += 1;
  }

  return creature;
}

function createTraits(species: Species, parents: Creature[]): Traits {
  const baseline =
    species === "frog"
      ? { speed: 1, sense: 1, boldness: 0.42, fertility: 1, metabolism: 1 }
      : { speed: 1.15, sense: 1.25, boldness: 0.72, fertility: 0.72, metabolism: 1.1 };

  if (parents.length === 0) {
    return mutateTraits(baseline, 0.16);
  }

  const inherited = parents.reduce(
    (traits, parent) => ({
      speed: traits.speed + parent.traits.speed / parents.length,
      sense: traits.sense + parent.traits.sense / parents.length,
      boldness: traits.boldness + parent.traits.boldness / parents.length,
      fertility: traits.fertility + parent.traits.fertility / parents.length,
      metabolism: traits.metabolism + parent.traits.metabolism / parents.length,
    }),
    { speed: 0, sense: 0, boldness: 0, fertility: 0, metabolism: 0 },
  );

  return mutateTraits(inherited, 0.1);
}

function mutateTraits(traits: Traits, strength: number): Traits {
  return {
    speed: clampTrait(traits.speed + (random() - 0.5) * strength),
    sense: clampTrait(traits.sense + (random() - 0.5) * strength),
    boldness: clampTrait(traits.boldness + (random() - 0.5) * strength),
    fertility: clampTrait(traits.fertility + (random() - 0.5) * strength),
    metabolism: clampTrait(traits.metabolism + (random() - 0.5) * strength),
  };
}

function clampTrait(value: number): number {
  return Math.min(1.8, Math.max(0.35, value));
}

function killCreature(x: number, y: number): void {
  const creature = creatures.get(keyFor(x, y));

  if (!creature) {
    return;
  }

  removeCreature(creature, "manual");
  render();
}

function removeCreature(creature: Creature, reason: "age" | "starvation" | "predation" | "manual"): void {
  creatures.delete(keyFor(creature.x, creature.y));

  if (creature.species === "frog") {
    stats.frogDeaths += 1;
  } else {
    stats.snakeDeaths += 1;
  }

  if (reason === "starvation") {
    stats.starvationDeaths += 1;
  }
}

function paintTerrain(value: Terrain, x: number, y: number): void {
  for (const cell of brushCells(x, y)) {
    const cellKey = keyFor(cell.x, cell.y);
    const creature = creatures.get(cellKey);

    if (value === "land") {
      terrain.delete(cellKey);
    } else {
      terrain.set(cellKey, value);
    }

    if (creature && !canCreatureUseTerrain(creature.species, value)) {
      removeCreature(creature, "manual");
    }
  }

  render();
}

function paintFood(x: number, y: number): void {
  for (const cell of brushCells(x, y)) {
    if (terrainAt(cell.x, cell.y) !== "rock") {
      food.set(keyFor(cell.x, cell.y), FOOD_MAX);
    }
  }

  render();
}

function brushCells(centerX: number, centerY: number): Array<{ x: number; y: number }> {
  const cells: Array<{ x: number; y: number }> = [];
  const radius = Math.floor(brushSize / 2);

  for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      const x = centerX + offsetX;
      const y = centerY + offsetY;

      if (isInsideWorld(x, y)) {
        cells.push({ x, y });
      }
    }
  }

  return cells;
}

function ageCreatures(): void {
  for (const creature of [...creatures.values()]) {
    const lifespan = creature.species === "frog" ? FROG_LIFESPAN_SECONDS : SNAKE_LIFESPAN_SECONDS;

    if (elapsedSeconds - creature.bornAtSecond >= lifespan) {
      removeCreature(creature, "age");
      continue;
    }

    creature.energy -= creature.species === "frog" ? frogEnergyCost(creature) : 1.15 * creature.traits.metabolism;

    if (creature.energy <= 0) {
      removeCreature(creature, "starvation");
    }
  }
}

function frogEnergyCost(frog: Creature): number {
  const habitatCost = terrainAt(frog.x, frog.y) === "water" ? 0.55 : 0.9;
  return habitatCost * frog.traits.metabolism;
}

function growFood(): void {
  for (const [position, amount] of [...food]) {
    const { x, y } = parseKey(position);

    if (terrainAt(x, y) === "rock") {
      food.delete(position);
      continue;
    }

    const waterBonus = countNearbyTerrain(x, y, "water", 1) > 0 ? 0.7 : 0.25;
    const nextAmount = Math.min(FOOD_MAX, amount + waterBonus);
    food.set(position, nextAmount);

    if (nextAmount > 6 && random() < 0.08) {
      const target = randomAdjacentOpenLand(x, y);

      if (target && !food.has(keyFor(target.x, target.y))) {
        food.set(keyFor(target.x, target.y), 2);
      }
    }
  }
}

function randomAdjacentOpenLand(x: number, y: number): { x: number; y: number } | null {
  return (
    shuffleCells(movementDirections)
      .map((direction) => ({ x: x + direction.x, y: y + direction.y }))
      .find((cell) => isInsideWorld(cell.x, cell.y) && terrainAt(cell.x, cell.y) !== "rock") ?? null
  );
}

function feedFrogs(): void {
  for (const frog of creaturesBySpecies("frog")) {
    const cellKey = keyFor(frog.x, frog.y);
    const availableFood = food.get(cellKey) ?? 0;

    if (availableFood <= 0) {
      continue;
    }

    const eaten = Math.min(availableFood, 3);
    frog.energy = Math.min(FROG_MAX_ENERGY, frog.energy + eaten);
    frog.memory.lastFood = { x: frog.x, y: frog.y, time: elapsedSeconds };

    if (availableFood - eaten <= 0.2) {
      food.delete(cellKey);
    } else {
      food.set(cellKey, availableFood - eaten);
    }
  }
}

function moveFrogs(): void {
  const movedCreatures = new Map<string, Creature>();

  for (const creature of creatures.values()) {
    if (creature.species !== "frog") {
      movedCreatures.set(keyFor(creature.x, creature.y), creature);
      continue;
    }

    const nextPosition = chooseFrogMove(creature, movedCreatures);
    movedCreatures.set(keyFor(nextPosition.x, nextPosition.y), {
      ...creature,
      x: nextPosition.x,
      y: nextPosition.y,
    });
  }

  creatures = movedCreatures;
}

function chooseFrogMove(
  frog: Creature,
  movedCreatures: Map<string, Creature>,
): { x: number; y: number } {
  updateFrogGoal(frog);
  observeFrogSurroundings(frog);
  const candidates = [
    ...shuffleCells(movementDirections).map((direction) => ({
      x: frog.x + direction.x,
      y: frog.y + direction.y,
    })),
    { x: frog.x, y: frog.y },
  ];

  return (
    candidates
      .filter((cell) => isInsideWorld(cell.x, cell.y))
      .filter((cell) => {
        const occupant = creatures.get(keyFor(cell.x, cell.y));
        return (
          canCreatureEnter("frog", cell.x, cell.y) &&
          (!occupant || occupant.id === frog.id) &&
          !movedCreatures.has(keyFor(cell.x, cell.y))
        );
      })
      .sort(
        (a, b) =>
          scoreFrogCell(frog, a.x, a.y, a.x === frog.x && a.y === frog.y) -
          scoreFrogCell(frog, b.x, b.y, b.x === frog.x && b.y === frog.y),
      )[0] ?? { x: frog.x, y: frog.y }
  );
}

function scoreFrogCell(frog: Creature, x: number, y: number, isCurrentCell: boolean): number {
  const card = behaviorCardFor("frog");
  const nearbyFrogs = countNeighbors(x, y, "frog");
  const crowdingPenalty = Math.max(0, nearbyFrogs - 2) * 2;
  const snakeDanger = countNeighbors(x, y, "snake") * 9 * card.safety * (1.35 - frog.traits.boldness * 0.35);
  const habitatBonus = terrainAt(x, y) === "water" ? -1.6 : 0;
  const foodBonus = -Math.min(food.get(keyFor(x, y)) ?? 0, 6) * 0.35 * frog.traits.sense * card.food;
  const rememberedFoodBonus =
    frog.goal === "forage" && frog.memory.lastFood && elapsedSeconds - frog.memory.lastFood.time < MEMORY_TTL_SECONDS
      ? -Math.max(0, 8 - distance(x, y, frog.memory.lastFood.x, frog.memory.lastFood.y)) * 0.18 * card.food
      : 0;
  const homeBonus =
    frog.goal === "hide" || frog.goal === "patrol"
      ? -Math.max(0, 8 - distance(x, y, frog.homeX, frog.homeY)) * 0.16 * card.territory
      : 0;
  const mateBonus = frog.goal === "mate" ? -nearbyFrogs * 0.45 * card.mating : 0;
  const stillnessPenalty = isCurrentCell ? 1.25 : 0;
  const randomJitter = random() * 1.2;

  return (
    crowdingPenalty +
    snakeDanger +
    habitatBonus +
    foodBonus +
    rememberedFoodBonus +
    homeBonus +
    mateBonus +
    stillnessPenalty +
    randomJitter
  );
}

function updateFrogGoal(frog: Creature): void {
  const card = behaviorCardFor("frog");

  if (card.safety >= 0.4 && (countNeighbors(frog.x, frog.y, "snake") > 0 || recentMemory(frog.memory.lastDanger))) {
    frog.goal = "hide";
    return;
  }

  if (card.food >= 0.4 && frog.energy < FROG_REPRODUCTION_ENERGY) {
    frog.goal = "forage";
    return;
  }

  if (card.mating >= 0.4 && canFrogReproduce(frog)) {
    frog.goal = "mate";
    return;
  }

  frog.goal = "patrol";
}

function observeFrogSurroundings(frog: Creature): void {
  const nearbySnake = findNearestCreature(frog, "snake", Math.ceil(3 * frog.traits.sense));

  if (nearbySnake) {
    frog.memory.lastDanger = { x: nearbySnake.x, y: nearbySnake.y, time: elapsedSeconds };
  }

  const nearestFood = findNearestFood(frog, Math.ceil(7 * frog.traits.sense));

  if (nearestFood) {
    frog.memory.lastFood = { ...nearestFood, time: elapsedSeconds };
  }
}

function moveSnakes(): void {
  for (const snake of creaturesBySpecies("snake")) {
    const steps = Math.max(1, Math.round(SNAKE_STEPS_PER_TICK * snake.traits.speed));

    for (let step = 0; step < steps; step += 1) {
      if (!creatures.has(keyFor(snake.x, snake.y))) {
        break;
      }

      moveSnakeOnce(snake);
    }
  }
}

function moveSnakeOnce(snake: Creature): void {
  updateSnakeGoal(snake);
  const adjacentFrog = findAdjacentCreature(snake, "frog");

  if (adjacentFrog) {
    eatFrog(snake, adjacentFrog);
    return;
  }

  const target = findNearestFrog(snake);
  const nextCell = target && behaviorCardFor("snake").hunting >= 0.2
    ? nextStepToward(snake, target)
    : randomSnakeStep(snake);

  if (!nextCell) {
    return;
  }

  const occupant = creatures.get(keyFor(nextCell.x, nextCell.y));

  if (occupant?.species === "frog") {
    eatFrog(snake, occupant);
    return;
  }

  if (!occupant) {
    moveCreature(snake, nextCell.x, nextCell.y);
  }
}

function updateSnakeGoal(snake: Creature): void {
  const card = behaviorCardFor("snake");
  snake.goal = card.hunting >= 0.2 && findNearestCreature(snake, "frog", Math.ceil(SNAKE_VISION_RADIUS * snake.traits.sense))
    ? "hunt"
    : "patrol";
}

function eatFrog(snake: Creature, frog: Creature): void {
  const oldX = snake.x;
  const oldY = snake.y;

  removeCreature(frog, "predation");
  stats.snakeKills += 1;
  snake.energy = Math.min(SNAKE_MAX_ENERGY, snake.energy + 9);
  snake.memory.lastKill = { x: frog.x, y: frog.y, time: elapsedSeconds };
  moveCreature(snake, frog.x, frog.y);
  reproduceSnake(snake, oldX, oldY);
}

function reproduceSnake(parent: Creature, preferredX: number, preferredY: number): void {
  if (creaturesBySpecies("snake").length >= MAX_SNAKES || parent.energy < 18 / parent.traits.fertility) {
    return;
  }

  const cell = isEmptyCell("snake", preferredX, preferredY)
    ? { x: preferredX, y: preferredY }
    : findOpenCellsNear(parent.x, parent.y, 1, new Set(), "snake")[0];

  if (cell) {
    parent.energy -= 6;
    const child = createCreature("snake", cell.x, cell.y, [parent]);
    creatures.set(keyFor(child.x, child.y), child);
  }
}

function moveCreature(creature: Creature, x: number, y: number): void {
  creatures.delete(keyFor(creature.x, creature.y));
  creature.x = x;
  creature.y = y;
  creatures.set(keyFor(creature.x, creature.y), creature);
}

function reproduceTouchingFrogs(): void {
  const frogCountNow = creaturesBySpecies("frog").length;

  if (frogCountNow >= MAX_FROGS) {
    return;
  }

  const newborns: Creature[] = [];
  const reservedCells = new Set<string>();

  for (const frog of creaturesBySpecies("frog")) {
    if (!canFrogReproduce(frog)) {
      continue;
    }

    for (const direction of movementDirections) {
      const neighbor = creatures.get(keyFor(frog.x + direction.x, frog.y + direction.y));

      if (!neighbor || neighbor.species !== "frog" || !canFrogReproduce(neighbor)) {
        continue;
      }

      if (localFrogDensity(frog.x, frog.y) > 7) {
        continue;
      }

      frog.lastReproducedAtSecond = elapsedSeconds;
      neighbor.lastReproducedAtSecond = elapsedSeconds;
      frog.energy -= 4;
      neighbor.energy -= 4;
      newborns.push(
        ...createFrogCluster(
          frog,
          neighbor,
          Math.min(FROG_BIRTH_COUNT, MAX_FROGS - frogCountNow - newborns.length),
          reservedCells,
        ),
      );

      if (frogCountNow + newborns.length >= MAX_FROGS) {
        addNewborns(newborns);
        return;
      }
    }
  }

  addNewborns(newborns);
}

function canFrogReproduce(frog: Creature): boolean {
  const age = elapsedSeconds - frog.bornAtSecond;
  const sinceLastReproduction = elapsedSeconds - frog.lastReproducedAtSecond;

  return (
    age >= FROG_MATURE_SECONDS / frog.traits.fertility &&
    frog.energy >= FROG_REPRODUCTION_ENERGY / frog.traits.fertility &&
    sinceLastReproduction >= FROG_REPRODUCTION_COOLDOWN_SECONDS
  );
}

function createFrogCluster(
  parentA: Creature,
  parentB: Creature,
  availableSlots: number,
  reservedCells: Set<string>,
): Creature[] {
  const newborns: Creature[] = [];
  const centerX = Math.round((parentA.x + parentB.x) / 2);
  const centerY = Math.round((parentA.y + parentB.y) / 2);
  const openCells = findOpenCellsNear(centerX, centerY, availableSlots, reservedCells, "frog");

  for (const cell of openCells) {
    reservedCells.add(keyFor(cell.x, cell.y));
    newborns.push(createCreature("frog", cell.x, cell.y, [parentA, parentB]));
  }

  return newborns;
}

function addNewborns(newborns: Creature[]): void {
  for (const newborn of newborns) {
    creatures.set(keyFor(newborn.x, newborn.y), newborn);
  }
}

function findOpenCellsNear(
  centerX: number,
  centerY: number,
  limit: number,
  reservedCells: Set<string>,
  species: Species,
): Array<{ x: number; y: number }> {
  const openCells: Array<{ x: number; y: number }> = [];
  const maxRadius = Math.max(grid.columns, grid.rows);

  for (let radius = 1; radius <= maxRadius && openCells.length < limit; radius += 1) {
    const candidates = shuffleCells(cellsOnRadius(centerX, centerY, radius));

    for (const cell of candidates) {
      if (openCells.length >= limit) {
        break;
      }

      const cellKey = keyFor(cell.x, cell.y);

      if (isEmptyCell(species, cell.x, cell.y) && !reservedCells.has(cellKey)) {
        openCells.push(cell);
      }
    }
  }

  return openCells;
}

function cellsOnRadius(centerX: number, centerY: number, radius: number): Array<{ x: number; y: number }> {
  const cells: Array<{ x: number; y: number }> = [];

  for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
    cells.push({ x: centerX + offsetX, y: centerY - radius });
    cells.push({ x: centerX + offsetX, y: centerY + radius });
  }

  for (let offsetY = -radius + 1; offsetY <= radius - 1; offsetY += 1) {
    cells.push({ x: centerX - radius, y: centerY + offsetY });
    cells.push({ x: centerX + radius, y: centerY + offsetY });
  }

  return cells;
}

function findAdjacentCreature(creature: Creature, species: Species): Creature | null {
  for (const direction of movementDirections) {
    const neighbor = creatures.get(keyFor(creature.x + direction.x, creature.y + direction.y));

    if (neighbor?.species === species) {
      return neighbor;
    }
  }

  return null;
}

function findNearestFrog(snake: Creature): Creature | null {
  return findNearestCreature(snake, "frog", Math.ceil(SNAKE_VISION_RADIUS * snake.traits.sense));
}

function nextStepToward(snake: Creature, target: Creature): { x: number; y: number } | null {
  const stepX = Math.sign(target.x - snake.x);
  const stepY = Math.sign(target.y - snake.y);
  const candidates = shuffleCells([
    { x: snake.x + stepX, y: snake.y + stepY },
    { x: snake.x + stepX, y: snake.y },
    { x: snake.x, y: snake.y + stepY },
  ]);

  return candidates.find((cell) => canSnakeEnter(cell.x, cell.y, snake.id)) ?? randomSnakeStep(snake);
}

function randomSnakeStep(snake: Creature): { x: number; y: number } | null {
  const card = behaviorCardFor("snake");
  const candidates = shuffleCells(movementDirections)
    .map((direction) => ({ x: snake.x + direction.x, y: snake.y + direction.y }))
    .filter((cell) => canSnakeEnter(cell.x, cell.y, snake.id));

  return (
    candidates.sort(
      (a, b) =>
        distance(a.x, a.y, snake.homeX, snake.homeY) * card.territory +
        random() -
        (distance(b.x, b.y, snake.homeX, snake.homeY) * card.territory + random()),
    )[0] ?? null
  );
}

function canSnakeEnter(x: number, y: number, snakeId: number): boolean {
  if (!isInsideWorld(x, y)) {
    return false;
  }

  const occupant = creatures.get(keyFor(x, y));
  return canCreatureEnter("snake", x, y) && (!occupant || occupant.id === snakeId || occupant.species === "frog");
}

function countNeighbors(x: number, y: number, species: Species): number {
  return movementDirections.reduce((count, direction) => {
    const neighbor = creatures.get(keyFor(x + direction.x, y + direction.y));
    return count + (neighbor?.species === species ? 1 : 0);
  }, 0);
}

function countNearby(x: number, y: number, species: Species, radius: number): number {
  let count = 0;

  for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      const neighbor = creatures.get(keyFor(x + offsetX, y + offsetY));
      count += neighbor?.species === species ? 1 : 0;
    }
  }

  return count;
}

function countNearbyTerrain(x: number, y: number, value: Terrain, radius: number): number {
  let count = 0;

  for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      count += terrainAt(x + offsetX, y + offsetY) === value ? 1 : 0;
    }
  }

  return count;
}

function countNearbyHome(x: number, y: number, radius: number): number {
  let count = 0;

  for (const creature of creatures.values()) {
    if (distance(x, y, creature.homeX, creature.homeY) <= radius) {
      count += 1;
    }
  }

  return count;
}

function findNearestCreature(origin: Creature, species: Species, radius: number): Creature | null {
  let nearest: Creature | null = null;
  let nearestDistance = Infinity;

  for (const creature of creaturesBySpecies(species)) {
    if (creature.id === origin.id) {
      continue;
    }

    const currentDistance = distance(origin.x, origin.y, creature.x, creature.y);

    if (currentDistance <= radius && currentDistance < nearestDistance) {
      nearest = creature;
      nearestDistance = currentDistance;
    }
  }

  return nearest;
}

function findNearestFood(origin: Creature, radius: number): { x: number; y: number } | null {
  let nearest: { x: number; y: number } | null = null;
  let nearestDistance = Infinity;

  for (const [position, amount] of food) {
    if (amount <= 0) {
      continue;
    }

    const cell = parseKey(position);
    const currentDistance = distance(origin.x, origin.y, cell.x, cell.y);

    if (currentDistance <= radius && currentDistance < nearestDistance) {
      nearest = cell;
      nearestDistance = currentDistance;
    }
  }

  return nearest;
}

function distance(firstX: number, firstY: number, secondX: number, secondY: number): number {
  return Math.abs(firstX - secondX) + Math.abs(firstY - secondY);
}

function recentMemory(memory: { time: number } | undefined): boolean {
  return Boolean(memory && elapsedSeconds - memory.time <= MEMORY_TTL_SECONDS);
}

function localFrogDensity(x: number, y: number): number {
  return countNearby(x, y, "frog", 2) - (creatures.get(keyFor(x, y))?.species === "frog" ? 1 : 0);
}

function creaturesBySpecies(species: Species): Creature[] {
  return [...creatures.values()].filter((creature) => creature.species === species);
}

function shuffleCells<T>(items: T[]): T[] {
  return [...items]
    .map((item) => ({ item, sort: random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ item }) => item);
}

function tickWorld(): void {
  elapsedSeconds += 1;
  growFood();
  feedFrogs();
  ageCreatures();
  reproduceTouchingFrogs();
  moveSnakes();
  moveFrogs();
  feedFrogs();
  reproduceTouchingFrogs();
  recordHistory();
  saveToBrowser();
  render();
}

function recordHistory(): void {
  history.push({
    time: elapsedSeconds,
    frogs: creaturesBySpecies("frog").length,
    snakes: creaturesBySpecies("snake").length,
    food: Math.round([...food.values()].reduce((sum, amount) => sum + amount, 0)),
    deaths: stats.frogDeaths + stats.snakeDeaths,
  });

  history = history.slice(-HISTORY_LIMIT);
}

function drawHistoryChart(): void {
  const width = chartCanvas.width;
  const height = chartCanvas.height;

  chartContext.fillStyle = "#0b0f12";
  chartContext.fillRect(0, 0, width, height);

  if (history.length < 2) {
    return;
  }

  const maxValue = Math.max(
    1,
    ...history.map((sample) => Math.max(sample.frogs, sample.snakes, sample.food / 6)),
  );

  drawSeries("frogs", "#79d86f", maxValue);
  drawSeries("snakes", "#d94a4a", maxValue);
  drawSeries("food", "#e1c85d", maxValue * 6);
}

function drawSeries(key: "frogs" | "snakes" | "food", color: string, maxValue: number): void {
  chartContext.strokeStyle = color;
  chartContext.lineWidth = 2;
  chartContext.beginPath();

  history.forEach((sample, index) => {
    const x = (index / (HISTORY_LIMIT - 1)) * chartCanvas.width;
    const y = chartCanvas.height - (sample[key] / maxValue) * (chartCanvas.height - 8) - 4;

    if (index === 0) {
      chartContext.moveTo(x, y);
    } else {
      chartContext.lineTo(x, y);
    }
  });

  chartContext.stroke();
}

function updateInspector(): void {
  if (!selectedCell || !isInsideWorld(selectedCell.x, selectedCell.y)) {
    inspectorTitle.textContent = "Inspector";
    inspectorBody.innerHTML = "<p>Select a cell with the inspect tool.</p>";
    return;
  }

  const creature = creatures.get(keyFor(selectedCell.x, selectedCell.y));
  const cellTerrain = terrainAt(selectedCell.x, selectedCell.y);
  const cellFood = food.get(keyFor(selectedCell.x, selectedCell.y)) ?? 0;
  const details = [
    ["Cell", `${selectedCell.x}, ${selectedCell.y}`],
    ["Terrain", cellTerrain],
    ["Food", cellFood.toFixed(1)],
    ["Nearby frogs", String(countNearby(selectedCell.x, selectedCell.y, "frog", 2))],
    ["Nearby snakes", String(countNearby(selectedCell.x, selectedCell.y, "snake", 3))],
  ];

  if (creature) {
    inspectorTitle.textContent = `${creature.species} #${creature.id}`;
    details.push(["Goal", creature.goal]);
    details.push(["Generation", String(creature.generation)]);
    details.push(["Parents", creature.parentIds.length > 0 ? creature.parentIds.join(", ") : "wild"]);
    details.push(["Home", `${creature.homeX}, ${creature.homeY}`]);
    details.push(["Age", `${elapsedSeconds - creature.bornAtSecond}s`]);
    details.push(["Energy", creature.energy.toFixed(1)]);
    details.push(["Can reproduce", creature.species === "frog" ? String(canFrogReproduce(creature)) : "on kill"]);
    details.push(["Traits", formatTraits(creature.traits)]);
    details.push(["Memory", formatMemory(creature.memory)]);
  } else {
    inspectorTitle.textContent = "Cell";
  }

  inspectorBody.innerHTML = details
    .map(([label, value]) => `<div class="metric-row"><span>${label}</span><strong>${value}</strong></div>`)
    .join("");
}

function formatTraits(traits: Traits): string {
  return `S${traits.speed.toFixed(1)} N${traits.sense.toFixed(1)} B${traits.boldness.toFixed(
    1,
  )} F${traits.fertility.toFixed(1)}`;
}

function formatMemory(memory: Memory): string {
  const memories = [];

  if (recentMemory(memory.lastFood)) {
    memories.push("food");
  }

  if (recentMemory(memory.lastDanger)) {
    memories.push("danger");
  }

  if (recentMemory(memory.lastKill)) {
    memories.push("kill");
  }

  return memories.length > 0 ? memories.join(", ") : "none";
}

function selectTool(tool: Tool): void {
  selectedTool = tool;

  for (const button of toolButtons) {
    button.classList.toggle("is-selected", button.dataset.tool === selectedTool);
    button.setAttribute("aria-pressed", String(button.dataset.tool === selectedTool));
  }
}

function selectOverlay(overlay: Overlay): void {
  selectedOverlay = overlay;

  for (const button of overlayButtons) {
    button.classList.toggle("is-selected", button.dataset.overlay === selectedOverlay);
    button.setAttribute("aria-pressed", String(button.dataset.overlay === selectedOverlay));
  }

  render();
}

function selectBehaviorSpecies(species: Species): void {
  selectedBehaviorSpecies = species;
  updateBehaviorCardUi();
}

function updateBehaviorCardUi(): void {
  const card = behaviorCardFor(selectedBehaviorSpecies);

  for (const button of behaviorSpeciesButtons) {
    button.classList.toggle("is-selected", button.dataset.behaviorSpecies === selectedBehaviorSpecies);
    button.setAttribute("aria-pressed", String(button.dataset.behaviorSpecies === selectedBehaviorSpecies));
  }

  for (const input of behaviorInputs) {
    const key = input.dataset.behavior;

    if (isBehaviorKey(key)) {
      input.value = String(card[key]);
    }
  }

  for (const value of behaviorValues) {
    const key = value.dataset.behaviorValue;

    if (isBehaviorKey(key)) {
      value.textContent = card[key].toFixed(1);
    }
  }
}

function updateBehaviorCard(key: BehaviorKey, value: number): void {
  behaviorCards[selectedBehaviorSpecies][key] = Math.max(0, Math.min(2, value));
  saveBehaviorCards();
  updateBehaviorCardUi();
  render();
}

function resetBehaviorCard(): void {
  behaviorCards[selectedBehaviorSpecies] = { ...DEFAULT_BEHAVIOR_CARDS[selectedBehaviorSpecies] };
  saveBehaviorCards();
  updateBehaviorCardUi();
  render();
}

function saveBehaviorCards(): void {
  localStorage.setItem(BEHAVIOR_CARD_KEY, JSON.stringify(behaviorCards));
}

function loadBehaviorCards(): void {
  const rawCards = localStorage.getItem(BEHAVIOR_CARD_KEY);

  if (!rawCards) {
    return;
  }

  const savedCards = JSON.parse(rawCards) as Partial<Record<Species, Partial<BehaviorCard>>>;
  behaviorCards = cloneBehaviorCards({
    frog: { ...DEFAULT_BEHAVIOR_CARDS.frog, ...savedCards.frog },
    snake: { ...DEFAULT_BEHAVIOR_CARDS.snake, ...savedCards.snake },
  });
}

function isBehaviorKey(value: string | undefined): value is BehaviorKey {
  return value === "food" || value === "safety" || value === "mating" || value === "territory" || value === "hunting";
}

function setPaused(nextPaused: boolean): void {
  isPaused = nextPaused;
  pauseToggle.setAttribute("aria-pressed", String(isPaused));
  pauseToggle.setAttribute("aria-label", isPaused ? "Resume simulation" : "Pause simulation");
  pauseIcon.textContent = isPaused ? ">" : "II";
}

function setCrtEnabled(nextEnabled: boolean): void {
  isCrtEnabled = nextEnabled;
  app.classList.toggle("crt-disabled", !isCrtEnabled);
  crtToggle.classList.toggle("is-selected", isCrtEnabled);
  crtToggle.setAttribute("aria-pressed", String(isCrtEnabled));
  localStorage.setItem(CRT_EFFECT_KEY, String(isCrtEnabled));
}

function setSpeed(nextSpeed: number): void {
  speedMultiplier = nextSpeed;

  for (const button of speedButtons) {
    button.classList.toggle("is-selected", Number(button.dataset.speed) === speedMultiplier);
    button.setAttribute("aria-pressed", String(Number(button.dataset.speed) === speedMultiplier));
  }
}

function setBrush(nextBrushSize: number): void {
  brushSize = nextBrushSize;
  brushSizeLabel.textContent = `${brushSize}x${brushSize}`;

  for (const button of brushButtons) {
    button.classList.toggle("is-selected", Number(button.dataset.brush) === brushSize);
    button.setAttribute("aria-pressed", String(Number(button.dataset.brush) === brushSize));
  }
}

function runWorldStep(): void {
  if (isPaused) {
    render();
    return;
  }

  for (let step = 0; step < speedMultiplier; step += 1) {
    tickWorld();
  }
}

function saveToBrowser(): void {
  localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(serializeWorld()));
}

function loadFromBrowser(): void {
  const rawWorld = localStorage.getItem(LOCAL_SAVE_KEY);

  if (!rawWorld) {
    return;
  }

  loadWorld(JSON.parse(rawWorld) as SavedWorld);
}

function serializeWorld(): SavedWorld {
  return {
    version: 3,
    elapsedSeconds,
    nextCreatureId,
    rngState,
    creatures: [...creatures.values()],
    terrain: [...terrain],
    food: [...food],
    stats,
    history,
    behaviorCards,
  };
}

function loadWorld(world: SavedWorld): void {
  elapsedSeconds = world.elapsedSeconds;
  nextCreatureId = world.nextCreatureId;
  rngState = world.rngState;
  creatures = new Map(
    world.creatures.map((creature) => {
      const hydratedCreature = hydrateCreature(creature);
      return [keyFor(hydratedCreature.x, hydratedCreature.y), hydratedCreature];
    }),
  );
  terrain = new Map(world.terrain);
  food = new Map(world.food);
  stats = { ...stats, ...world.stats };
  history = world.history;
  behaviorCards = cloneBehaviorCards(world.behaviorCards ?? behaviorCards);
  saveBehaviorCards();
  updateBehaviorCardUi();
  selectedCell = null;
  removeOffscreenState();
  render();
}

function hydrateCreature(creature: Creature): Creature {
  return {
    ...creature,
    homeX: creature.homeX ?? creature.x,
    homeY: creature.homeY ?? creature.y,
    generation: creature.generation ?? 0,
    parentIds: creature.parentIds ?? [],
    traits: creature.traits ?? createTraits(creature.species, []),
    memory: creature.memory ?? {},
    goal: creature.goal ?? (creature.species === "frog" ? "forage" : "patrol"),
  };
}

function exportWorld(): void {
  const blob = new Blob([JSON.stringify(serializeWorld(), null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `pixel-world-${elapsedSeconds}s.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function resetWorld(seed: number | string = DEFAULT_RNG_SEED): void {
  nextCreatureId = 1;
  elapsedSeconds = 0;
  rngState = normalizeSeed(seed);
  creatures = new Map();
  terrain = new Map();
  food = new Map();
  history = [];
  selectedCell = null;
  stats = {
    frogBirths: 0,
    frogDeaths: 0,
    snakeBirths: 0,
    snakeDeaths: 0,
    snakeKills: 0,
    starvationDeaths: 0,
  };
  saveToBrowser();
  render();
}

function seedPondScenario(seed: number | string = DEFAULT_RNG_SEED): void {
  resetWorld(seed);
  const centerX = Math.floor(grid.columns / 2);
  const centerY = Math.floor(grid.rows / 2);

  for (let x = centerX - 10; x <= centerX + 10; x += 1) {
    for (let y = centerY - 6; y <= centerY + 6; y += 1) {
      const distance = Math.hypot((x - centerX) / 10, (y - centerY) / 6);

      if (distance <= 1) {
        terrain.set(keyFor(x, y), "water");
      }

      if (distance > 0.9 && distance < 1.55 && random() < 0.7) {
        food.set(keyFor(x, y), 7);
      }
    }
  }

  for (let index = 0; index < 18; index += 1) {
    const x = centerX - 13 + Math.floor(random() * 26);
    const y = centerY - 9 + Math.floor(random() * 18);
    spawnCreature("frog", x, y);
  }

  spawnCreature("snake", centerX + 18, centerY);
  spawnCreature("snake", centerX - 18, centerY + 2);
  recordHistory();
  saveToBrowser();
  render();
}

function loadScenarioFromUrl(): boolean {
  const params = new URLSearchParams(window.location.search);
  const scenario = params.get("scenario");

  if (scenario !== "pond") {
    return false;
  }

  seedPondScenario(params.get("seed") ?? DEFAULT_RNG_SEED);
  return true;
}

function updateScenarioUrl(scenario: "pond", seed: number): void {
  const url = new URL(window.location.href);
  url.searchParams.set("scenario", scenario);
  url.searchParams.set("seed", String(seed));
  window.history.replaceState(null, "", url);
}

function clearScenarioUrl(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete("scenario");
  url.searchParams.delete("seed");
  window.history.replaceState(null, "", url);
}

function mixHexColors(from: string, to: string, ratio: number): string {
  const fromRgb = hexToRgb(from);
  const toRgb = hexToRgb(to);

  if (!fromRgb || !toRgb) {
    return from;
  }

  const channel = (fromChannel: number, toChannel: number) =>
    Math.round(fromChannel + (toChannel - fromChannel) * ratio);

  return `rgb(${channel(fromRgb.r, toRgb.r)}, ${channel(fromRgb.g, toRgb.g)}, ${channel(
    fromRgb.b,
    toRgb.b,
  )})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);

  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  const cell = getCellFromPointer(event);

  if (event.button === 2) {
    if (creatures.has(keyFor(cell.x, cell.y))) {
      killCreature(cell.x, cell.y);
    } else {
      paintTerrain("land", cell.x, cell.y);
      for (const brushCell of brushCells(cell.x, cell.y)) {
        food.delete(keyFor(brushCell.x, brushCell.y));
      }
      render();
    }
    saveToBrowser();
    return;
  }

  if (event.button === 0) {
    if (selectedTool === "inspect") {
      selectedCell = cell;
      render();
    } else if (selectedTool === "frog" || selectedTool === "snake") {
      for (const brushCell of brushCells(cell.x, cell.y)) {
        spawnCreature(selectedTool, brushCell.x, brushCell.y);
      }
      reproduceTouchingFrogs();
      render();
    } else if (selectedTool === "food") {
      paintFood(cell.x, cell.y);
    } else {
      paintTerrain(selectedTool, cell.x, cell.y);
    }

    saveToBrowser();
  }
});

canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

for (const button of toolButtons) {
  button.addEventListener("click", () => {
    const tool = button.dataset.tool;

    if (
      tool === "frog" ||
      tool === "snake" ||
      tool === "water" ||
      tool === "rock" ||
      tool === "land" ||
      tool === "food" ||
      tool === "inspect"
    ) {
      selectTool(tool);
    }
  });
}

for (const button of overlayButtons) {
  button.addEventListener("click", () => {
    const overlay = button.dataset.overlay;

    if (
      overlay === "none" ||
      overlay === "population" ||
      overlay === "danger" ||
      overlay === "food" ||
      overlay === "habitat" ||
      overlay === "territory"
    ) {
      selectOverlay(overlay);
    }
  });
}

for (const button of behaviorSpeciesButtons) {
  button.addEventListener("click", () => {
    const species = button.dataset.behaviorSpecies;

    if (species === "frog" || species === "snake") {
      selectBehaviorSpecies(species);
    }
  });
}

for (const input of behaviorInputs) {
  input.addEventListener("input", () => {
    const key = input.dataset.behavior;

    if (isBehaviorKey(key)) {
      updateBehaviorCard(key, Number(input.value));
    }
  });
}

pauseToggle.addEventListener("click", () => {
  setPaused(!isPaused);
});

crtToggle.addEventListener("click", () => {
  setCrtEnabled(!isCrtEnabled);
});

for (const button of speedButtons) {
  button.addEventListener("click", () => {
    const speed = Number(button.dataset.speed);

    if (speed === 1 || speed === 2 || speed === 4) {
      setSpeed(speed);
    }
  });
}

for (const button of brushButtons) {
  button.addEventListener("click", () => {
    const nextBrushSize = Number(button.dataset.brush);

    if (nextBrushSize === 1 || nextBrushSize === 3 || nextBrushSize === 5) {
      setBrush(nextBrushSize);
    }
  });
}

for (const button of actionButtons) {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "save") {
      saveToBrowser();
    }

    if (action === "load") {
      loadFromBrowser();
    }

    if (action === "export") {
      exportWorld();
    }

    if (action === "import") {
      importInput.click();
    }

    if (action === "scenario") {
      const seed = createShareSeed();
      seedPondScenario(seed);
      updateScenarioUrl("pond", seed);
    }

    if (action === "reset") {
      resetWorld();
      clearScenarioUrl();
    }

    if (action === "reset-behavior") {
      resetBehaviorCard();
    }
  });
}

importInput.addEventListener("change", async () => {
  const file = importInput.files?.[0];

  if (!file) {
    return;
  }

  loadWorld(JSON.parse(await file.text()) as SavedWorld);
  saveToBrowser();
  importInput.value = "";
});

window.addEventListener("keydown", (event) => {
  const hotkeys: Record<string, Tool> = {
    "1": "frog",
    "2": "snake",
    "3": "water",
    "4": "rock",
    "5": "land",
    "6": "food",
    i: "inspect",
  };

  if (hotkeys[event.key]) {
    selectTool(hotkeys[event.key]);
  }

  if (event.key === " ") {
    event.preventDefault();
    setPaused(!isPaused);
  }
});

window.addEventListener("resize", resizeCanvas);
window.setInterval(runWorldStep, STEP_MS);
loadBehaviorCards();
selectTool(selectedTool);
selectOverlay(selectedOverlay);
selectBehaviorSpecies(selectedBehaviorSpecies);
setBrush(brushSize);
setSpeed(speedMultiplier);
setPaused(isPaused);
setCrtEnabled(isCrtEnabled);
resizeCanvas();

if (!loadScenarioFromUrl()) {
  loadFromBrowser();
}
