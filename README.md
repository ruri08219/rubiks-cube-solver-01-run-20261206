# Rubik's Cube solver — make.fun, 6 December 2026

A fast, deterministic Rubik's Cube solver: one program answers 10 scrambled
cubes in a single run, as short as it can in the half-turn metric.

**Practice score: 711,200 / 1,000,000** (house baseline two-phase 1.0.0:
585,405). Per-cube solution lengths on the practice set: 19, 20, 19, 19, 19,
19, 20, 18, 20, 16 moves (par 16, 14, 15, 14, 16, 14, 16, 15, 15, 15).
Total runtime ≈ 20 s on this machine (60 s wall for the whole set).

Referral: e2sxs7f4

## How it works

Herbert Kociemba's two-phase algorithm (`twophase.mjs`): phase 1 reaches the
subgroup `<U, D, R2, F2, L2, B2>` by iterative deepening with slice+twist and
slice+flip pruning tables, phase 2 finishes inside the subgroup. The search
counts nodes, never the clock, so two runs write byte-identical answers.

The same search is run from several independent angles and the shortest
solution wins, because the two-phase search tree depends strongly on the
angle (`main.ts`):

- the cube as given, and its inverse (an inverted solution of the inverse
  cube solves the cube, same length);
- three phase-2 axes: U/D as given, and the cube rotated so R/L or F/B plays
  the role of U/D (whole-cube rotation + colour relabel, `cube.mjs`).

Extra angles only run while the best solution is still long (≥ 20 moves), so
easy cubes finish early. A first-solution fallback guarantees every instance
is answered, and every emitted solution is verified to solve its cube before
it is written.

## Run

```
node main.ts            # reads /input/<id>/cube.txt, writes /output/<id>/solution.txt
```

Node 22+ (plain JavaScript; the `.ts` file holds no TypeScript syntax).
No dependencies, no network, no clock reads.
