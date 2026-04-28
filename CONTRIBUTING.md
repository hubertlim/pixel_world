# Contributing

Thanks for contributing to Pixel World.

## Before You Start

- Read [README.md](./README.md) for project context.
- Read [ROADMAP.md](./ROADMAP.md) to understand the current direction.
- Prefer small, focused pull requests over large mixed changes.

## Good First Contribution Areas

- balancing frog and snake behavior
- improving inspector clarity and mobile usability
- making charts and overlays easier to read
- refining save/load UX
- splitting large simulation logic into clearer modules
- polishing docs and examples

## Fun First Issues

These are good places to start because they are visible in the app and easy for other people to understand:

- add a new scenario preset
- add one new event type to a future event ticker
- improve a tooltip, label, or small-screen control
- add a chart series for births, deaths, kills, or starvation
- make an overlay easier to read
- add a short README screenshot or example world

## Pull Request Guidelines

- Keep changes scoped to one main goal.
- Update documentation when behavior or controls change.
- Avoid unrelated refactors in the same PR.
- Call out any tradeoffs, follow-up work, or known limitations in the PR description.

## Repo Conventions

- Use Node `>=20.19.0`.
- Keep formatting simple and consistent with the existing codebase.
- Preserve the current visual language unless the change is intentionally design-focused.
- Do not commit generated `dist/` output.

## Verification

When you can run checks in your environment, use:

```sh
npm run check
npm run build
```

For container-first workflows:

```sh
docker compose up --build web
```
