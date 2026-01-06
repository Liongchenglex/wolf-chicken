// Deterministic procedural level generator + validator.
// Run: node generator.js
const fs = require('fs');
const path = require('path');

// Simple seedable RNG (mulberry32)
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(seed) {
  const rnd = mulberry32(seed);
  return {
    next: () => rnd(),
    pick: (arr) => arr[Math.floor(rnd() * arr.length)],
    shuffle: (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
  };
}

// Templates: graphs with coords and undirected edges (listed as pairs).
// Organized by difficulty: small (7-9 nodes), medium (12-18 nodes), large (20-30 nodes)
const templates = [
  // === SMALL TEMPLATES (7-9 nodes) - Easy ===
  {
    id: 'triangle',
    difficulty: 'easy',
    nodes: {
      A: { x: 160, y: 40 },
      B: { x: 40, y: 280 },
      C: { x: 280, y: 280 },
      D: { x: 100, y: 140 },
      E: { x: 220, y: 140 },
      F: { x: 160, y: 220 },
      G: { x: 160, y: 160 }
    },
    undirectedEdges: [
      ['A', 'D'], ['A', 'E'], ['B', 'D'], ['C', 'E'], ['B', 'F'], ['C', 'F'],
      ['D', 'G'], ['E', 'G'], ['F', 'G']
    ]
  },
  {
    id: 'cross',
    difficulty: 'easy',
    nodes: {
      A: { x: 160, y: 40 },
      B: { x: 40, y: 160 },
      C: { x: 280, y: 160 },
      D: { x: 160, y: 280 },
      E: { x: 160, y: 160 },
      F: { x: 100, y: 100 },
      G: { x: 220, y: 100 },
      H: { x: 100, y: 220 },
      I: { x: 220, y: 220 }
    },
    undirectedEdges: [
      ['A', 'E'], ['B', 'E'], ['C', 'E'], ['D', 'E'],
      ['F', 'A'], ['F', 'B'], ['G', 'A'], ['G', 'C'],
      ['H', 'B'], ['H', 'D'], ['I', 'C'], ['I', 'D']
    ]
  },
  {
    id: 'hexagon',
    difficulty: 'easy',
    nodes: {
      A: { x: 160, y: 40 },
      B: { x: 260, y: 100 },
      C: { x: 260, y: 220 },
      D: { x: 160, y: 280 },
      E: { x: 60, y: 220 },
      F: { x: 60, y: 100 },
      G: { x: 160, y: 160 }
    },
    undirectedEdges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'A'],
      ['A', 'G'], ['C', 'G'], ['E', 'G']
    ]
  },
  {
    id: 'diamond',
    difficulty: 'easy',
    nodes: {
      A: { x: 160, y: 40 },
      B: { x: 100, y: 120 },
      C: { x: 220, y: 120 },
      D: { x: 60, y: 200 },
      E: { x: 160, y: 200 },
      F: { x: 260, y: 200 },
      G: { x: 160, y: 280 }
    },
    undirectedEdges: [
      ['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'E'], ['C', 'F'],
      ['D', 'G'], ['E', 'G'], ['F', 'G']
    ]
  },

  // === MEDIUM TEMPLATES (12-18 nodes) - Medium ===
  {
    id: 'grid4x4',
    difficulty: 'medium',
    nodes: {
      A: { x: 40, y: 40 }, B: { x: 120, y: 40 }, C: { x: 200, y: 40 }, D: { x: 280, y: 40 },
      E: { x: 40, y: 120 }, F: { x: 120, y: 120 }, G: { x: 200, y: 120 }, H: { x: 280, y: 120 },
      I: { x: 40, y: 200 }, J: { x: 120, y: 200 }, K: { x: 200, y: 200 }, L: { x: 280, y: 200 },
      M: { x: 40, y: 280 }, N: { x: 120, y: 280 }, O: { x: 200, y: 280 }, P: { x: 280, y: 280 }
    },
    undirectedEdges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'],
      ['E', 'F'], ['F', 'G'], ['G', 'H'],
      ['I', 'J'], ['J', 'K'], ['K', 'L'],
      ['M', 'N'], ['N', 'O'], ['O', 'P'],
      ['A', 'E'], ['E', 'I'], ['I', 'M'],
      ['B', 'F'], ['F', 'J'], ['J', 'N'],
      ['C', 'G'], ['G', 'K'], ['K', 'O'],
      ['D', 'H'], ['H', 'L'], ['L', 'P']
    ]
  },
  {
    id: 'tree',
    difficulty: 'medium',
    nodes: {
      A: { x: 160, y: 40 },
      B: { x: 80, y: 100 }, C: { x: 240, y: 100 },
      D: { x: 40, y: 160 }, E: { x: 120, y: 160 }, F: { x: 200, y: 160 }, G: { x: 280, y: 160 },
      H: { x: 20, y: 220 }, I: { x: 60, y: 220 }, J: { x: 100, y: 220 }, K: { x: 140, y: 220 },
      L: { x: 180, y: 220 }, M: { x: 220, y: 220 }, N: { x: 260, y: 220 }, O: { x: 300, y: 220 }
    },
    undirectedEdges: [
      ['A', 'B'], ['A', 'C'],
      ['B', 'D'], ['B', 'E'], ['C', 'F'], ['C', 'G'],
      ['D', 'H'], ['D', 'I'], ['E', 'J'], ['E', 'K'],
      ['F', 'L'], ['F', 'M'], ['G', 'N'], ['G', 'O']
    ]
  },
  {
    id: 'spiral',
    difficulty: 'medium',
    nodes: {
      A: { x: 160, y: 160 },
      B: { x: 200, y: 160 }, C: { x: 200, y: 120 }, D: { x: 160, y: 120 },
      E: { x: 120, y: 120 }, F: { x: 120, y: 160 }, G: { x: 120, y: 200 },
      H: { x: 160, y: 200 }, I: { x: 200, y: 200 }, J: { x: 240, y: 200 },
      K: { x: 240, y: 160 }, L: { x: 240, y: 120 }, M: { x: 240, y: 80 },
      N: { x: 200, y: 80 }, O: { x: 160, y: 80 }
    },
    undirectedEdges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'G'],
      ['G', 'H'], ['H', 'I'], ['I', 'J'], ['J', 'K'], ['K', 'L'], ['L', 'M'],
      ['M', 'N'], ['N', 'O'], ['O', 'D']
    ]
  },
  {
    id: 'double_ring',
    difficulty: 'medium',
    nodes: {
      A: { x: 80, y: 80 }, B: { x: 160, y: 60 }, C: { x: 240, y: 80 },
      D: { x: 270, y: 160 }, E: { x: 240, y: 240 }, F: { x: 160, y: 260 },
      G: { x: 80, y: 240 }, H: { x: 50, y: 160 },
      I: { x: 120, y: 120 }, J: { x: 200, y: 120 }, K: { x: 200, y: 200 }, L: { x: 120, y: 200 }
    },
    undirectedEdges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'G'], ['G', 'H'], ['H', 'A'],
      ['I', 'J'], ['J', 'K'], ['K', 'L'], ['L', 'I'],
      ['A', 'I'], ['C', 'J'], ['E', 'K'], ['G', 'L']
    ]
  },

  // === LARGE TEMPLATES (20-30 nodes) - Hard ===
  {
    id: 'grid5x5',
    difficulty: 'hard',
    nodes: {
      A: { x: 30, y: 30 }, B: { x: 90, y: 30 }, C: { x: 150, y: 30 }, D: { x: 210, y: 30 }, E: { x: 270, y: 30 },
      F: { x: 30, y: 90 }, G: { x: 90, y: 90 }, H: { x: 150, y: 90 }, I: { x: 210, y: 90 }, J: { x: 270, y: 90 },
      K: { x: 30, y: 150 }, L: { x: 90, y: 150 }, M: { x: 150, y: 150 }, N: { x: 210, y: 150 }, O: { x: 270, y: 150 },
      P: { x: 30, y: 210 }, Q: { x: 90, y: 210 }, R: { x: 150, y: 210 }, S: { x: 210, y: 210 }, T: { x: 270, y: 210 },
      U: { x: 30, y: 270 }, V: { x: 90, y: 270 }, W: { x: 150, y: 270 }, X: { x: 210, y: 270 }, Y: { x: 270, y: 270 }
    },
    undirectedEdges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'],
      ['F', 'G'], ['G', 'H'], ['H', 'I'], ['I', 'J'],
      ['K', 'L'], ['L', 'M'], ['M', 'N'], ['N', 'O'],
      ['P', 'Q'], ['Q', 'R'], ['R', 'S'], ['S', 'T'],
      ['U', 'V'], ['V', 'W'], ['W', 'X'], ['X', 'Y'],
      ['A', 'F'], ['F', 'K'], ['K', 'P'], ['P', 'U'],
      ['B', 'G'], ['G', 'L'], ['L', 'Q'], ['Q', 'V'],
      ['C', 'H'], ['H', 'M'], ['M', 'R'], ['R', 'W'],
      ['D', 'I'], ['I', 'N'], ['N', 'S'], ['S', 'X'],
      ['E', 'J'], ['J', 'O'], ['O', 'T'], ['T', 'Y']
    ]
  },
  {
    id: 'maze',
    difficulty: 'hard',
    nodes: {
      A: { x: 40, y: 40 }, B: { x: 100, y: 40 }, C: { x: 160, y: 40 }, D: { x: 220, y: 40 }, E: { x: 280, y: 40 },
      F: { x: 40, y: 100 }, G: { x: 100, y: 100 }, H: { x: 160, y: 100 }, I: { x: 220, y: 100 }, J: { x: 280, y: 100 },
      K: { x: 40, y: 160 }, L: { x: 100, y: 160 }, M: { x: 160, y: 160 }, N: { x: 220, y: 160 }, O: { x: 280, y: 160 },
      P: { x: 40, y: 220 }, Q: { x: 100, y: 220 }, R: { x: 160, y: 220 }, S: { x: 220, y: 220 }, T: { x: 280, y: 220 },
      U: { x: 40, y: 280 }, V: { x: 100, y: 280 }, W: { x: 160, y: 280 }, X: { x: 220, y: 280 }, Y: { x: 280, y: 280 }
    },
    undirectedEdges: [
      ['A', 'B'], ['B', 'C'], ['D', 'E'],
      ['F', 'G'], ['H', 'I'], ['I', 'J'],
      ['K', 'L'], ['L', 'M'], ['M', 'N'],
      ['P', 'Q'], ['R', 'S'], ['S', 'T'],
      ['U', 'V'], ['V', 'W'], ['X', 'Y'],
      ['A', 'F'], ['B', 'G'], ['C', 'H'], ['D', 'I'], ['E', 'J'],
      ['F', 'K'], ['G', 'L'], ['H', 'M'], ['I', 'N'], ['J', 'O'],
      ['K', 'P'], ['L', 'Q'], ['M', 'R'], ['N', 'S'], ['O', 'T'],
      ['P', 'U'], ['Q', 'V'], ['R', 'W'], ['S', 'X'], ['T', 'Y'],
      ['C', 'D'], ['N', 'O'], ['W', 'X']
    ]
  },
  {
    id: 'pyramid',
    difficulty: 'hard',
    nodes: {
      A: { x: 160, y: 20 },
      B: { x: 120, y: 60 }, C: { x: 200, y: 60 },
      D: { x: 80, y: 100 }, E: { x: 140, y: 100 }, F: { x: 180, y: 100 }, G: { x: 240, y: 100 },
      H: { x: 40, y: 140 }, I: { x: 100, y: 140 }, J: { x: 160, y: 140 }, K: { x: 200, y: 140 }, L: { x: 280, y: 140 },
      M: { x: 20, y: 180 }, N: { x: 70, y: 180 }, O: { x: 120, y: 180 }, P: { x: 160, y: 180 },
      Q: { x: 200, y: 180 }, R: { x: 250, y: 180 }, S: { x: 300, y: 180 },
      T: { x: 40, y: 220 }, U: { x: 90, y: 220 }, V: { x: 140, y: 220 }, W: { x: 180, y: 220 },
      X: { x: 230, y: 220 }, Y: { x: 280, y: 220 }
    },
    undirectedEdges: [
      ['A', 'B'], ['A', 'C'],
      ['B', 'D'], ['B', 'E'], ['C', 'F'], ['C', 'G'],
      ['D', 'H'], ['D', 'I'], ['E', 'I'], ['E', 'J'], ['F', 'J'], ['F', 'K'], ['G', 'K'], ['G', 'L'],
      ['H', 'M'], ['H', 'N'], ['I', 'N'], ['I', 'O'], ['J', 'O'], ['J', 'P'],
      ['K', 'Q'], ['K', 'R'], ['L', 'R'], ['L', 'S'],
      ['M', 'T'], ['N', 'T'], ['N', 'U'], ['O', 'U'], ['O', 'V'], ['P', 'V'], ['P', 'W'],
      ['Q', 'W'], ['Q', 'X'], ['R', 'X'], ['R', 'Y'], ['S', 'Y']
    ]
  },
  {
    id: 'network',
    difficulty: 'hard',
    nodes: {
      A: { x: 160, y: 30 }, B: { x: 80, y: 80 }, C: { x: 240, y: 80 },
      D: { x: 40, y: 130 }, E: { x: 120, y: 130 }, F: { x: 200, y: 130 }, G: { x: 280, y: 130 },
      H: { x: 60, y: 180 }, I: { x: 140, y: 180 }, J: { x: 180, y: 180 }, K: { x: 260, y: 180 },
      L: { x: 30, y: 230 }, M: { x: 100, y: 230 }, N: { x: 160, y: 230 }, O: { x: 220, y: 230 }, P: { x: 290, y: 230 },
      Q: { x: 70, y: 280 }, R: { x: 130, y: 280 }, S: { x: 190, y: 280 }, T: { x: 250, y: 280 }
    },
    undirectedEdges: [
      ['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['C', 'G'],
      ['D', 'H'], ['E', 'H'], ['E', 'I'], ['F', 'J'], ['F', 'K'], ['G', 'K'],
      ['H', 'L'], ['H', 'M'], ['I', 'M'], ['I', 'N'], ['J', 'N'], ['J', 'O'], ['K', 'O'], ['K', 'P'],
      ['L', 'Q'], ['M', 'Q'], ['M', 'R'], ['N', 'R'], ['N', 'S'], ['O', 'S'], ['O', 'T'], ['P', 'T'],
      ['E', 'J'], ['I', 'J']
    ]
  }
];

function undirectedToDirectedEdges(pairs) {
  const out = [];
  for (const [u, v] of pairs) {
    out.push([u, v], [v, u]);
  }
  return out;
}

function buildAdj(edges) {
  const adj = {};
  for (const [u, v] of edges) {
    if (!adj[u]) adj[u] = [];
    adj[u].push(v);
  }
  return adj;
}

function bfsDistance(adj, src, dst) {
  if (src === dst) return 0;
  const visited = new Set([src]);
  const q = [[src, 0]];
  while (q.length) {
    const [cur, d] = q.shift();
    for (const nxt of adj[cur] || []) {
      if (visited.has(nxt)) continue;
      if (nxt === dst) return d + 1;
      visited.add(nxt);
      q.push([nxt, d + 1]);
    }
  }
  return Infinity;
}

function wolfGreedyStep(adj, from, target, coop) {
  if (from === target) return from;
  const prev = new Map([[from, null]]);
  const q = [from];
  while (q.length) {
    const cur = q.shift();
    for (const nxt of adj[cur] || []) {
      if (nxt === coop) continue; // wolf cannot enter coop
      if (prev.has(nxt)) continue;
      prev.set(nxt, cur);
      if (nxt === target) {
        let step = nxt;
        while (prev.get(step) !== from) step = prev.get(step);
        return step;
      }
      q.push(nxt);
    }
  }
  return from; // no path
}

function isSolvable(level) {
  const adj = buildAdj(level.edges);
  const startState = {
    chicken: level.start.chicken,
    wolf: level.start.wolf,
    turn: 'CHICKEN'
  };
  const visited = new Set();

  const key = (s) => `${s.chicken}|${s.wolf}|${s.turn}`;

  const terminal = (s) => {
    if (s.chicken === level.coop) return 'CHICKEN_WINS';
    if (s.wolf === s.chicken) return 'WOLF_WINS';
    return 'ONGOING';
  };

  function dfs(state) {
    const k = key(state);
    if (visited.has(k)) return false;
    visited.add(k);

    const outcome = terminal(state);
    if (outcome === 'CHICKEN_WINS') return true;
    if (outcome === 'WOLF_WINS') return false;

    if (state.turn === 'CHICKEN') {
      const moves = adj[state.chicken] || [];
      for (const move of moves) {
        const nextState = { chicken: move, wolf: state.wolf, turn: 'WOLF' };
        if (dfs(nextState)) return true;
      }
      return false;
    } else {
      const wolfNext = wolfGreedyStep(adj, state.wolf, state.chicken, level.coop);
      const nextState = { chicken: state.chicken, wolf: wolfNext, turn: 'CHICKEN' };
      return dfs(nextState);
    }
  }

  return dfs(startState);
}

function isGraphConnected(nodes, edges) {
  // Check if all nodes are reachable from any starting node
  const nodeList = Object.keys(nodes);
  if (nodeList.length === 0) return false;

  const adj = buildAdj(edges);
  const visited = new Set([nodeList[0]]);
  const queue = [nodeList[0]];

  while (queue.length) {
    const cur = queue.shift();
    for (const nxt of adj[cur] || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }

  return visited.size === nodeList.length;
}

function validate(level, minWolfDistance = 2) {
  const { nodes, edges, start, coop } = level;
  const nodeSet = new Set(Object.keys(nodes));
  if (!nodeSet.has(coop) || !nodeSet.has(start.chicken) || !nodeSet.has(start.wolf)) return false;
  if (start.chicken === start.wolf || start.chicken === coop || start.wolf === coop) return false;
  if (edges.some(([u, v]) => !nodeSet.has(u) || !nodeSet.has(v))) return false;

  // Check graph connectivity first to avoid wasting time on disconnected graphs
  if (!isGraphConnected(nodes, edges)) return false;

  const adj = buildAdj(edges);
  const dc = bfsDistance(adj, start.chicken, coop);
  if (dc < 2 || dc === Infinity) return false;
  const dwc = bfsDistance(adj, start.wolf, start.chicken);
  if (dwc < minWolfDistance || dwc === Infinity) return false;
  if ((adj[start.chicken] || []).length < 1) return false;

  // CRITICAL: Ensure wolf has at least one valid move (excluding coop)
  const wolfNeighbors = adj[start.wolf] || [];
  const validWolfMoves = wolfNeighbors.filter(node => node !== coop);
  if (validWolfMoves.length < 1) return false; // wolf is blocked by coop

  // CRITICAL: Ensure wolf can actually reach the chicken (not isolated by coop)
  // Use BFS to find all nodes reachable from wolf WITHOUT passing through coop
  const wolfReachable = new Set([start.wolf]);
  const queue = [start.wolf];
  while (queue.length) {
    const cur = queue.shift();
    for (const nxt of adj[cur] || []) {
      if (nxt === coop) continue; // wolf cannot pass through coop
      if (wolfReachable.has(nxt)) continue;
      wolfReachable.add(nxt);
      queue.push(nxt);
    }
  }
  if (!wolfReachable.has(start.chicken)) return false; // wolf is isolated from chicken

  return isSolvable(level);
}

function pruneEdgesSymmetric(template, rng, maxDrops) {
  const pairs = template.undirectedEdges.slice();
  const shuffled = rng.shuffle(pairs);
  const kept = [];
  const drops = Math.min(maxDrops, pairs.length - 1); // ensure at least 1 edge remains
  for (let i = 0; i < shuffled.length; i++) {
    if (i < drops) continue; // skip first 'drops' edges
    kept.push(shuffled[i]); // keep the rest
  }
  return undirectedToDirectedEdges(kept);
}

function instantiate(template, rng, difficulty = 'medium') {
  const nodes = template.nodes;
  const ids = Object.keys(nodes);
  const coop = rng.pick(ids);
  const chicken = rng.pick(ids.filter((n) => n !== coop));
  const wolf = rng.pick(ids.filter((n) => n !== coop && n !== chicken));

  // Adjust edge pruning based on difficulty
  let maxDrops = 0;
  if (difficulty === 'easy') {
    maxDrops = 0; // no pruning for easy levels
  } else if (difficulty === 'medium') {
    maxDrops = Math.min(2, Math.floor(template.undirectedEdges.length * 0.15));
  } else {
    maxDrops = Math.min(4, Math.floor(template.undirectedEdges.length * 0.25));
  }

  const edges = pruneEdgesSymmetric(template, rng, maxDrops);
  return {
    id: '',
    name: '',
    nodes,
    edges,
    start: { chicken, wolf },
    coop,
    difficulty
  };
}

function generateLevels(count, seed = 1234) {
  const rng = makeRng(seed);
  const out = [];
  let attempts = 0;

  // Difficulty progression: easy -> medium -> hard
  const easyCount = Math.floor(count * 0.3); // first 30% are easy
  const mediumCount = Math.floor(count * 0.4); // next 40% are medium
  const hardCount = count - easyCount - mediumCount; // remaining are hard

  // Filter templates by difficulty
  const easyTemplates = templates.filter(t => t.difficulty === 'easy');
  const mediumTemplates = templates.filter(t => t.difficulty === 'medium');
  const hardTemplates = templates.filter(t => t.difficulty === 'hard');

  while (out.length < count && attempts < count * 30) {
    attempts++;

    // Select template pool based on current progress
    let tmpl, difficulty, minWolfDistance;
    if (out.length < easyCount) {
      tmpl = rng.pick(easyTemplates);
      difficulty = 'easy';
      minWolfDistance = 2; // easier: wolf starts 2 steps away
    } else if (out.length < easyCount + mediumCount) {
      tmpl = rng.pick(mediumTemplates);
      difficulty = 'medium';
      minWolfDistance = 2; // medium: wolf starts 2 steps away
    } else {
      tmpl = rng.pick(hardTemplates);
      difficulty = 'hard';
      minWolfDistance = 3; // harder: wolf starts farther (3 steps)
    }

    const level = instantiate(tmpl, rng, difficulty);
    if (validate(level, minWolfDistance)) {
      const idx = out.length + 1;
      level.id = `gen-${idx}`;
      level.name = `${tmpl.id} #${idx}`;
      out.push(level);
    }
  }
  return out;
}

function main() {
  const target = 20;
  const seed = 20240613;
  const levels = generateLevels(target, seed);
  if (levels.length < target) {
    console.warn(`Only generated ${levels.length}/${target} levels. Increase attempts or relax constraints.`);
  }
  const outPath = path.join(__dirname, 'levels.json');
  fs.writeFileSync(outPath, JSON.stringify(levels, null, 2));
  console.log(`Wrote ${levels.length} levels to ${outPath}`);
}

if (require.main === module) {
  main();
}
