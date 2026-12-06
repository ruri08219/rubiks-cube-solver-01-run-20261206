// Rubik's Cube solver entry — "Build the best Rubik's Cube solver, 6 December 2026".
//
// Strategy (deterministic, node-count budgeted, no clock):
//   * Herbert Kociemba's two-phase algorithm (twophase.mjs) solves each cube.
//   * The same search is run from several independent angles and the shortest
//     solution wins, because the two-phase search tree depends strongly on the
//     angle it is run from:
//       - the cube as given and its inverse (an inverted solution of the
//         inverse cube solves the cube, same length),
//       - three phase-2 axes: U/D as given, and the cube rotated so R/L or
//         F/B plays the role of U/D (cube.mjs rotate/relabel).
//   * Searches run in a fixed order with a fixed node budget each; extra
//     angles only run while the best solution is still long (>= 20 moves), so
//     easy cubes finish early and the total work stays bounded.
//   * A first-solution fallback guarantees every instance is answered.
//
// Input:  /input/<id>/cube.txt (or $MAKEFUN_INPUT_DIR); output: /output/<id>/solution.txt.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName, parseMoves, invertCube, invertMoves, rotateFacelets, relabelFacelets, unrotateMoves, ROT_RL, ROT_FB, FACE_RL, FACE_FB } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Node budget per two-phase search. */
const NODES = 10000000;
/** Extra search angles only run while the best solution is at least this long. */
const LONG = 20;

initTables();

/** Solves one cube; returns the shortest move list found (never null). */
function solveCube(cube) {
  let best = null;
  let bestLen = Infinity;

  // One search angle: `target` is the cube to solve (already rotated /
  // inverted as needed); `back` maps its solution moves to the original cube.
  const attempt = (target, back) => {
    const r = solve(target, { maxLength: 22, nodes: NODES });
    if (!r.moves) return;
    const mv = back(r.moves);
    if (mv.length < bestLen) { best = mv; bestLen = mv.length; }
  };
  const identity = (mv) => mv;
  const invertBack = (mv) => invertMoves(mv);
  const axisBack = (faceMap) => (mv) => parseMoves(unrotateMoves(mv.map(moveName).join(' '), faceMap));

  // Angle set 1: U/D axis, forward and inverse.
  attempt(cube, identity);
  attempt(invertCube(cube), invertBack);
  // Angle set 2: R/L and F/B axes, forward — only while the best is still long.
  if (best === null || bestLen >= LONG) {
    for (const [M, FM] of [[ROT_RL, FACE_RL], [ROT_FB, FACE_FB]]) {
      const rc = Cube.fromFacelets(relabelFacelets(rotateFacelets(cube.toFacelets(), M), FM));
      attempt(rc, axisBack(FM));
    }
  }
  // Angle set 3: R/L and F/B axes, inverse — only while the best is still long.
  if (best === null || bestLen >= LONG) {
    for (const [M, FM] of [[ROT_RL, FACE_RL], [ROT_FB, FACE_FB]]) {
      const rc = Cube.fromFacelets(relabelFacelets(rotateFacelets(cube.toFacelets(), M), FM));
      attempt(invertCube(rc), (mv) => parseMoves(unrotateMoves(invertMoves(mv).map(moveName).join(' '), FM)));
    }
  }
  // Fallback: a first solution, so every instance is always answered.
  if (best === null) {
    const r = solve(cube, { maxLength: 22, first: true });
    best = r.moves ?? [];
  }
  // Safety: never emit a solution that does not solve the cube.
  if (best.length > 0 && !cube.clone().apply(best).isSolved()) {
    const r = solve(cube, { maxLength: 22, first: true });
    best = r.moves ?? [];
  }
  return best;
}

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveCube(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
