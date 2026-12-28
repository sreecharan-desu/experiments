import test from "node:test";
import assert from "node:assert/strict";

import {
  buildHistory,
  computeStandings,
  isRoundComplete,
  pairRound,
} from "../src/lib/swiss.ts";

const players = (n) =>
  Array.from({ length: n }, (_, i) => ({
    userId: `u${i + 1}`,
    username: `player${i + 1}`,
    rating: 1600 - i * 50,
  }));

/** Plays a round out, letting the higher seed win every game. */
const decide = (round, pairings, bye) => {
  const results = pairings.map((p) => ({
    round,
    whiteUserId: p.white.userId,
    blackUserId: p.black.userId,
    result: p.white.rating >= p.black.rating ? "white" : "black",
  }));
  if (bye) {
    results.push({ round, whiteUserId: bye.userId, blackUserId: "", bye: true });
  }
  return results;
};

test("first round uses the Dutch split (top half vs bottom half)", () => {
  const field = players(8);
  const { pairings, bye } = pairRound(field, []);
  assert.equal(bye, null);

  const keys = pairings
    .map((p) => [p.white.userId, p.black.userId].sort().join("-"))
    .sort();
  assert.deepEqual(keys, ["u1-u5", "u2-u6", "u3-u7", "u4-u8"]);
});

test("pairs everyone exactly once in a round", () => {
  const { pairings, bye } = pairRound(players(8), []);
  assert.equal(pairings.length, 4);
  assert.equal(bye, null);

  const seen = pairings.flatMap((p) => [p.white.userId, p.black.userId]);
  assert.equal(new Set(seen).size, 8);
});

test("an odd field gives exactly one bye", () => {
  const { pairings, bye } = pairRound(players(7), []);
  assert.equal(pairings.length, 3);
  assert.ok(bye);

  const seen = pairings.flatMap((p) => [p.white.userId, p.black.userId]);
  assert.equal(seen.length, 6);
  assert.ok(!seen.includes(bye.userId));
});

test("the bye goes to the lowest ranked player who has not had one", () => {
  const field = players(5);
  const first = pairRound(field, []);
  assert.equal(first.bye.userId, "u5");

  const results = decide(1, first.pairings, first.bye);
  const second = pairRound(field, results);
  assert.notEqual(second.bye.userId, "u5");
});

test("no player is ever paired with the same opponent twice", () => {
  const field = players(8);
  let results = [];
  const met = new Set();

  for (let round = 1; round <= 5; round += 1) {
    const { pairings, bye } = pairRound(field, results);
    for (const p of pairings) {
      const key = [p.white.userId, p.black.userId].sort().join("-");
      assert.ok(!met.has(key), `rematch in round ${round}: ${key}`);
      met.add(key);
    }
    results = results.concat(decide(round, pairings, bye));
  }
});

test("colours stay balanced and never repeat three times running", () => {
  const field = players(8);
  let results = [];

  for (let round = 1; round <= 5; round += 1) {
    const { pairings, bye } = pairRound(field, results);
    results = results.concat(decide(round, pairings, bye));
  }

  const history = buildHistory(field, results);
  for (const p of field) {
    const colours = history.get(p.userId).colours;
    const whites = colours.filter((c) => c === "w").length;
    const blacks = colours.length - whites;
    assert.ok(
      Math.abs(whites - blacks) <= 2,
      `${p.userId} colour spread ${whites}w/${blacks}b`,
    );

    for (let i = 2; i < colours.length; i += 1) {
      const three =
        colours[i] === colours[i - 1] && colours[i - 1] === colours[i - 2];
      assert.ok(!three, `${p.userId} had three ${colours[i]} in a row`);
    }
  }
});

test("players on the same score are paired together where possible", () => {
  const field = players(8);
  const first = pairRound(field, []);
  const results = decide(1, first.pairings, first.bye);

  const { pairings } = pairRound(field, results);
  const history = buildHistory(field, results);

  for (const p of pairings) {
    const w = history.get(p.white.userId).points;
    const b = history.get(p.black.userId).points;
    assert.equal(w, b, `${p.white.userId}(${w}) vs ${p.black.userId}(${b})`);
  }
});

test("a bye is worth a full point", () => {
  const field = players(3);
  const results = [{ round: 1, whiteUserId: "u3", blackUserId: "", bye: true }];
  const standings = computeStandings(field, results);
  const u3 = standings.find((s) => s.userId === "u3");

  assert.equal(u3.points, 1);
  assert.equal(u3.played, 0);
  assert.equal(u3.hadBye, true);
});

test("standings rank on points, then Sonneborn-Berger", () => {
  const field = players(4);
  const results = [
    { round: 1, whiteUserId: "u1", blackUserId: "u4", result: "white" },
    { round: 1, whiteUserId: "u2", blackUserId: "u3", result: "white" },
    { round: 2, whiteUserId: "u1", blackUserId: "u2", result: "draw" },
    { round: 2, whiteUserId: "u3", blackUserId: "u4", result: "white" },
  ];

  const standings = computeStandings(field, results);

  // u1 and u2 both finish on 1.5, but u2 beat a stronger opponent.
  assert.equal(standings[0].points, 1.5);
  assert.equal(standings[1].points, 1.5);

  // u2 beat u3 (1 point) and drew u1 (1.5): 1 + 0.75.
  assert.equal(standings[0].userId, "u2");
  assert.equal(standings[0].sonnebornBerger, 1.75);

  // u1 beat u4 (0 points) and drew u2 (1.5): 0 + 0.75.
  assert.equal(standings[1].userId, "u1");
  assert.equal(standings[1].sonnebornBerger, 0.75);

  assert.deepEqual(
    standings.map((s) => s.userId),
    ["u2", "u1", "u3", "u4"],
  );
  assert.equal(standings[3].points, 0);
});

test("win, draw and loss counts exclude byes", () => {
  const field = players(3);
  const results = [
    { round: 1, whiteUserId: "u1", blackUserId: "u2", result: "draw" },
    { round: 1, whiteUserId: "u3", blackUserId: "", bye: true },
  ];

  const [u3] = computeStandings(field, results).filter((s) => s.userId === "u3");
  assert.equal(u3.played, 0);
  assert.equal(u3.wins, 0);

  const [u1] = computeStandings(field, results).filter((s) => s.userId === "u1");
  assert.equal(u1.draws, 1);
  assert.equal(u1.played, 1);
});

test("a round is incomplete until every game has a result", () => {
  const results = [
    { round: 1, whiteUserId: "u1", blackUserId: "u2", result: "white" },
    { round: 1, whiteUserId: "u3", blackUserId: "u4" },
  ];

  assert.equal(isRoundComplete(results, 1), false);
  results[1].result = "draw";
  assert.equal(isRoundComplete(results, 1), true);
  assert.equal(isRoundComplete(results, 2), false);
});

test("an unfinished game still blocks a rematch next round", () => {
  const field = players(4);
  const results = [
    { round: 1, whiteUserId: "u1", blackUserId: "u2" },
    { round: 1, whiteUserId: "u3", blackUserId: "u4" },
  ];

  const { pairings } = pairRound(field, results);
  for (const p of pairings) {
    const key = [p.white.userId, p.black.userId].sort().join("-");
    assert.ok(key !== "u1-u2" && key !== "u3-u4", `unexpected rematch ${key}`);
  }
});

test("rematches are allowed rather than failing once opponents run out", () => {
  const field = players(4);
  let results = [];

  // Four players can only produce three distinct rounds.
  for (let round = 1; round <= 4; round += 1) {
    const { pairings, bye } = pairRound(field, results);
    assert.equal(pairings.length, 2);
    results = results.concat(decide(round, pairings, bye));
  }
});

test("pairing a field of one is rejected", () => {
  assert.throws(() => pairRound(players(1), []), /At least two players/);
});

test("invariants hold across odd and even fields with random results", () => {
  // Deterministic generator so a failure is reproducible.
  let seed = 12345;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };

  for (const size of [5, 6, 9, 12, 13]) {
    const field = players(size);
    let results = [];

    for (let round = 1; round <= 5; round += 1) {
      const { pairings, bye } = pairRound(field, results);

      assert.equal(pairings.length, Math.floor(size / 2));
      assert.equal(Boolean(bye), size % 2 === 1);

      const seen = pairings.flatMap((p) => [p.white.userId, p.black.userId]);
      assert.equal(new Set(seen).size, seen.length, `duplicate player, size ${size}`);
      if (bye) assert.ok(!seen.includes(bye.userId));

      results = results.concat(
        pairings.map((p) => {
          const roll = random();
          return {
            round,
            whiteUserId: p.white.userId,
            blackUserId: p.black.userId,
            result: roll < 0.45 ? "white" : roll < 0.9 ? "black" : "draw",
          };
        }),
      );
      if (bye) {
        results.push({ round, whiteUserId: bye.userId, blackUserId: "", bye: true });
      }
    }

    // Nobody sits out twice while someone else has never had a bye.
    const history = buildHistory(field, results);
    const byeCounts = results.filter((r) => r.bye).map((r) => r.whiteUserId);
    assert.equal(new Set(byeCounts).size, byeCounts.length, `repeat bye, size ${size}`);

    // Points across the field must equal one per game plus one per bye.
    const total = computeStandings(field, results).reduce((sum, s) => sum + s.points, 0);
    const games = results.filter((r) => !r.bye).length;
    const byes = results.length - games;
    assert.equal(total, games + byes, `score total wrong for size ${size}`);

    for (const p of field) {
      const colours = history.get(p.userId).colours;
      for (let i = 2; i < colours.length; i += 1) {
        const three = colours[i] === colours[i - 1] && colours[i - 1] === colours[i - 2];
        assert.ok(!three, `${p.userId} had three ${colours[i]} in a row (size ${size})`);
      }
    }
  }
});
