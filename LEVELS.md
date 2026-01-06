# Level data reference

This app loads levels from JSON (see `levels.json`). Swap or add levels by editing JSON only—no code changes required.

Schema
```json
{
  "id": "string",              // unique level id
  "name": "string",            // display name (optional)
  "nodes": {
    "NodeId": { "x": number, "y": number } // coordinates for rendering
  },
  "edges": [
    ["fromNodeId", "toNodeId"] // directed edge; include both directions if bidirectional
  ],
  "start": {
    "chicken": "NodeId",
    "wolf": "NodeId"
  },
  "coop": "NodeId"             // coop node id
}
```

Example (matches current prototype)
```json
{
  "id": "level-1",
  "name": "3x3 Intro",
  "nodes": {
    "A": { "x": 40, "y": 40 },
    "B": { "x": 160, "y": 40 },
    "C": { "x": 280, "y": 40 },
    "D": { "x": 40, "y": 160 },
    "E": { "x": 160, "y": 160 },
    "F": { "x": 280, "y": 160 },
    "G": { "x": 40, "y": 280 },
    "H": { "x": 160, "y": 280 },
    "I": { "x": 280, "y": 280 }
  },
  "edges": [
    ["A", "B"], ["A", "D"],
    ["B", "A"], ["B", "C"], ["B", "E"],
    ["C", "B"], ["C", "F"],
    ["D", "A"], ["D", "E"], ["D", "G"],
    ["E", "B"], ["E", "D"], ["E", "F"], ["E", "H"],
    ["F", "C"], ["F", "E"], ["F", "I"],
    ["G", "D"], ["G", "H"],
    ["H", "E"], ["H", "G"], ["H", "I"],
    ["I", "F"], ["I", "H"]
  ],
  "start": { "chicken": "A", "wolf": "I" },
  "coop": "C"
}
```

How the app loads a level
- `levels.json` exports an array of level objects.
- `App.js` selects the current level by index and derives:
  - `positions` from `level.nodes`
  - `adjacency` from `level.edges`
  - `coop` from `level.coop`
  - `start` positions from `level.start`
- Rendering, movement validation, and pathfinding all use these derived structures; no hardcoded graph remains.

Swap levels
- Add another object to `levels.json` following the schema; the array order is the progression order.
- To start on a different level by default, change the initial `levelIndex` in `App.js` (currently `0`).
- One bug = one data fix: adjust node coords, edges, or start/coop values in JSON to correct issues without touching code. If you intend undirected movement, ensure each connection is listed both ways (e.g., `["A","B"]` and `["B","A"]`) to avoid one-way dead-ends.

Validation pipeline (cheap gates used in-app)
1) Start-node sanity: chicken, wolf, and coop must all exist; chicken ≠ wolf; chicken ≠ coop; wolf ≠ coop.
2) Distance checks (BFS on directed edges): distance(chicken, coop) ≥ 2; distance(wolf, chicken) ≥ 1.
3) Reachability: there must be a path from chicken start to coop (ignoring the wolf).
If any check fails, the level is marked invalid and movement is blocked; fix the JSON data.
