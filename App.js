import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import levels from './levels.json';

export default function App() {
  // Wolf always moves once per turn using greedy pathfinding

  const [levelIndex, setLevelIndex] = useState(0);
  const level = levels[levelIndex] ?? levels[0];

  const positions = level.nodes;
  const nodes = useMemo(() => Object.keys(positions), [positions]);

  const adjacency = useMemo(() => {
    const map = {};
    for (const [from, to] of level.edges) {
      if (!map[from]) map[from] = [];
      map[from].push(to);
    }
    return map;
  }, [level.edges]);

  const edges = useMemo(() => level.edges.map(([from, to]) => ({ from, to })), [level.edges]);

  const coop = level.coop;

  const [chicken, setChicken] = useState(level.start.chicken);
  const [wolf, setWolf] = useState(level.start.wolf);
  const [outcome, setOutcome] = useState('ongoing');
  const [validationError, setValidationError] = useState(null);
  const [turnNumber, setTurnNumber] = useState(0); // increments each chicken move

  useEffect(() => {
    setChicken(level.start.chicken);
    setWolf(level.start.wolf);
    setOutcome('ongoing');
    setValidationError(null);
    setTurnNumber(0);
  }, [levelIndex, level.start.chicken, level.start.wolf]);

  useEffect(() => {
    const nodeSet = new Set(nodes);
    if (!nodeSet.has(coop)) return setValidationError('Invalid level: coop node missing');
    if (!nodeSet.has(level.start.chicken)) return setValidationError('Invalid level: chicken start missing');
    if (!nodeSet.has(level.start.wolf)) return setValidationError('Invalid level: wolf start missing');
    if (level.start.chicken === level.start.wolf) return setValidationError('Invalid level: chicken and wolf start on same node');
    if (level.start.chicken === coop) return setValidationError('Invalid level: chicken starts on coop');
    if (level.start.wolf === coop) return setValidationError('Invalid level: wolf starts on coop');
    for (const [from, to] of level.edges) {
      if (!nodeSet.has(from) || !nodeSet.has(to)) {
        return setValidationError('Invalid level: edge references missing node');
      }
    }
    const bfsDistance = (start, goal) => {
      if (start === goal) return 0;
      const visited = new Set([start]);
      const queue = [[start, 0]];
      while (queue.length) {
        const [cur, dist] = queue.shift();
        for (const nxt of adjacency[cur] || []) {
          if (visited.has(nxt)) continue;
          if (nxt === goal) return dist + 1;
          visited.add(nxt);
          queue.push([nxt, dist + 1]);
        }
      }
      return Infinity;
    };
    const distChickenCoop = bfsDistance(level.start.chicken, coop);
    if (distChickenCoop < 2) return setValidationError('Invalid level: chicken too close to coop (distance < 2)');
    const distWolfChicken = bfsDistance(level.start.wolf, level.start.chicken);
    if (distWolfChicken < 1) return setValidationError('Invalid level: wolf too close to chicken (distance < 1)');
    if (distChickenCoop === Infinity) return setValidationError('Invalid level: no path from chicken start to coop');
    // reachability from chicken start to coop
    const visited = new Set([level.start.chicken]);
    const queue = [level.start.chicken];
    while (queue.length) {
      const cur = queue.shift();
      if (cur === coop) return setValidationError(null);
      for (const nxt of adjacency[cur] || []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    setValidationError('Invalid level: no path from chicken start to coop');
  }, [adjacency, coop, level.edges, level.start.chicken, level.start.wolf, nodes]);

  function bfsNextStep(from, goal) {
    if (from === goal) return from;
    const prev = new Map([[from, null]]);
    const queue = [from];
    while (queue.length) {
      const cur = queue.shift();
      for (const nxt of adjacency[cur] || []) {
        if (nxt === coop) continue; // wolf cannot enter coop
        if (prev.has(nxt)) continue;
        prev.set(nxt, cur);
        if (nxt === goal) {
          let step = nxt;
          while (prev.get(step) !== from) step = prev.get(step);
          return step;
        }
        queue.push(nxt);
      }
    }
    return from; // no path
  }

  function checkOutcome(ch, wo) {
    if (ch === coop) return 'chicken_wins';
    if (wo === ch) return 'wolf_wins';
    return 'ongoing';
  }

  function moveChickenTo(dest) {
    if (validationError) return;
    if (outcome !== 'ongoing') return;
    if (!adjacency[chicken]?.includes(dest)) return; // illegal tap ignored
    let nextChicken = dest;
    let nextWolf = wolf;
    let nextOutcome = checkOutcome(nextChicken, nextWolf);

    // Wolf moves once per turn
    if (nextOutcome === 'ongoing') {
      const target = bfsNextStep(nextWolf, nextChicken);
      if (adjacency[nextWolf]?.includes(target)) {
        nextWolf = target;
        nextOutcome = checkOutcome(nextChicken, nextWolf);
      }
    }

    const nextTurn = turnNumber + 1;
    setTurnNumber(nextTurn);

    if (nextOutcome === 'chicken_wins' && levelIndex < levels.length - 1) {
      setLevelIndex(levelIndex + 1);
      return;
    }

    setChicken(nextChicken);
    setWolf(nextWolf);
    setOutcome(nextOutcome);
  }

  function reset() {
    setChicken(level.start.chicken);
    setWolf(level.start.wolf);
    setOutcome('ongoing');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.title}>Chicken vs Wolf (Expo Go prototype)</Text>
      <Text style={styles.level}>
        Level {levelIndex + 1} / {levels.length} — {level.name || level.id}
      </Text>
      <View style={styles.board}>
        {edges.map(({ from, to }) => {
          const start = positions[from];
          const end = positions[to];
          const dx = end.x - start.x;
          const dy = end.y - start.y;
          const length = Math.hypot(dx, dy);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          return (
            <View
              key={`${from}-${to}`}
              style={[
                styles.edge,
                {
                  width: length,
                  left: start.x,
                  top: start.y,
                  transform: [{ rotate: `${angle}deg` }]
                }
              ]}
            />
          );
        })}

        {nodes.map((id) => {
          const { x, y } = positions[id];
          const isCoop = id === coop;
          const isAdjacent = adjacency[chicken]?.includes(id);
          return (
            <Pressable
              key={id}
              onPress={() => moveChickenTo(id)}
              disabled={!isAdjacent}
              style={({ pressed }) => [
                styles.node,
                isCoop && styles.coop,
                isAdjacent && styles.nodeActive,
                pressed && styles.nodePressed,
                { left: x - 20, top: y - 20 }
              ]}
            >
              <Text style={styles.nodeLabel}>{id}</Text>
            </Pressable>
          );
        })}

        {positions[chicken] && (
          <View
            style={[
              styles.chicken,
              { left: positions[chicken].x - 12, top: positions[chicken].y - 12 }
            ]}
          />
        )}
        {positions[wolf] && (
          <View
            style={[
              styles.wolf,
              { left: positions[wolf].x - 12, top: positions[wolf].y - 12 }
            ]}
          />
        )}
      </View>

      <Text style={styles.status}>
        {outcome === 'ongoing'
          ? `Chicken: ${chicken} | Wolf: ${wolf} | Coop: ${coop}`
          : `Game over: ${outcome}`}
      </Text>

      {validationError ? (
        <Text style={styles.error}>{validationError}</Text>
      ) : (
        <Text style={styles.hint}>
          Tap a connected node to move the chicken. Wolf cannot step on the coop. Wins auto-advance to the next level.
        </Text>
      )}

      <Pressable style={styles.reset} onPress={reset}>
        <Text style={styles.btnText}>Reset</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 24,
    backgroundColor: '#f7f7f7'
  },
  title: {
    fontSize: 18,
    marginBottom: 12,
    fontWeight: '600'
  },
  level: {
    fontSize: 14,
    marginBottom: 8
  },
  board: {
    width: 320,
    height: 320,
    position: 'relative',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ccc'
  },
  edge: {
    height: 2,
    backgroundColor: '#ccc',
    position: 'absolute',
    transformOrigin: '0% 50%'
  },
  node: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e9e9e9',
    borderWidth: 2,
    borderColor: '#555',
    alignItems: 'center',
    justifyContent: 'center'
  },
  coop: {
    borderColor: 'seagreen',
    borderWidth: 3,
    backgroundColor: '#f4fff4'
  },
  nodeLabel: {
    fontSize: 12,
    color: '#333',
    fontWeight: '600'
  },
  chicken: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'gold',
    borderWidth: 1,
    borderColor: '#9b7c00'
  },
  wolf: {
    position: 'absolute',
    width: 24,
    height: 24,
    backgroundColor: 'firebrick',
    borderWidth: 1,
    borderColor: '#7a0f0f'
  },
  status: {
    marginVertical: 12,
    fontSize: 14
  },
  reset: {
    marginTop: 12,
    backgroundColor: '#ccc',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6
  },
  btnText: {
    fontSize: 14,
    fontWeight: '600'
  },
  nodeActive: {
    borderColor: '#1d72b8'
  },
  nodePressed: {
    opacity: 0.6
  },
  hint: {
    marginTop: 8,
    fontSize: 12,
    color: '#555'
  },
  error: {
    marginTop: 8,
    fontSize: 12,
    color: 'firebrick'
  }
});
