/* Tap in Order engine (mini-game 9): a shuffled n×n grid of 1…n². UI-free; the layout is repeatable per seed. */
function makeTap(E) {
  const layout = (n, seed) => E.util.shuffle([...Array(n * n)].map((_, k) => k + 1), E.rng(seed));
  return { layout };
}
const Tap = makeTap(Engine);
