# Procedural level generator + validator

Goal: generate many small graph chase levels automatically, reject unwinnable or trivial ones, and keep everything deterministic (seeded).

Inputs
- Templates: 5–15 node graphs with coordinates and full bidirectional edges. Stored as JSON objects.
- Count: number of levels to produce (e.g., 50).
- Seed: to make generation repeatable.

Randomization knobs
- Start nodes: pick distinct chicken, wolf, coop.
- Edge removals: drop a few undirected edge pairs to introduce choke points (symmetric removal).

Validation (hard gates; reject on failure)
1) Existence/distinctness: chicken, wolf, coop exist; chicken ≠ wolf; chicken ≠ coop; wolf ≠ coop.
2) Edge sanity: all edges reference existing nodes.
3) Distance checks (BFS on directed edges):
   - distance(chicken, coop) ≥ 2 (avoid trivial wins).
   - distance(wolf, chicken) ≥ 1 (no overlap).
4) Reachability: coop is reachable from chicken start (BFS); if not, reject as impossible.
5) Optional shape guard: chicken start has at least 1 outgoing edge (not stuck).

Generation loop
```
while levels.length < target:
  pick template (seeded shuffle)
  prune a few undirected edge pairs (seeded)
  pick distinct chicken/wolf/coop (seeded)
  if validate(level): accept (assign id/name), else discard and continue
```

Templates (current set)
- Grid3x3, Ring8, Ladder, Hub, Zigzag (see generator.js for definitions). Add more to increase variety.

Determinism
- Use a simple seedable RNG (e.g., mulberry32) and never call Math.random.
- Apply RNG for template choice, edge pruning, and start node picks.

Rejection rules (clear and minimal)
- Fail any of: missing nodes, distinctness violations, edge references missing nodes, distance(chicken,coop)<2, distance(wolf,chicken)<1, coop unreachable.

Output
- `generated-levels.json`: array of accepted levels matching the app schema `{id,name,nodes,edges,start,coop}`.
- Overwrite `levels.json` when you want to play with the newly generated set.
