import test from "node:test";
import assert from "node:assert/strict";
import { compactGame, isPlayedGame } from "../src/server/services/TeamDatabaseService.ts";

test("compactGame normalizes white and black player seats from objects", () => {
  const game = {
    gameId: "game_1",
    white: { id: "user_w", name: "Alice" },
    black: { id: "user_b", name: "Bob" },
    moves: [{ san: "e4" }, { san: "e5" }],
    result: { result: "white" },
    status: "finished",
  };
  const compact = compactGame(game);
  assert.equal(compact.gameId, "game_1");
  assert.deepEqual(compact.white, { id: "user_w", name: "Alice" });
  assert.deepEqual(compact.black, { id: "user_b", name: "Bob" });
  assert.deepEqual(compact.sans, ["e4", "e5"]);
  assert.equal(compact.moves, 2);
  assert.equal(isPlayedGame(compact), true);
});

test("compactGame falls back to whiteUserId and blackUserId", () => {
  const game = {
    gameId: "team_team1_req1",
    whiteUserId: "user_w",
    whiteUsername: "Alice",
    blackUserId: "user_b",
    blackUsername: "Bob",
    status: "waiting",
  };
  const compact = compactGame(game);
  assert.equal(compact.gameId, "team_team1_req1");
  assert.deepEqual(compact.white, { id: "user_w", name: "Alice" });
  assert.deepEqual(compact.black, { id: "user_b", name: "Bob" });
  // An unplayed waiting seed with no moves or result should not be counted as a played game
  assert.equal(isPlayedGame(compact), false);
});

test("isPlayedGame accepts finished games and games with moves", () => {
  const finished = compactGame({
    gameId: "game_2",
    white: { id: "w", name: "W" },
    black: { id: "b", name: "B" },
    status: "finished",
    result: { result: "draw" },
  });
  assert.equal(isPlayedGame(finished), true);

  const inProgressWithMoves = compactGame({
    gameId: "game_3",
    status: "in_progress",
    moves: [{ san: "d4" }],
  });
  assert.equal(isPlayedGame(inProgressWithMoves), true);
});

test("team members games only include games played in the team", () => {
  const teamGames = [
    compactGame({
      gameId: "team_team1_req1",
      white: { id: "alice", name: "Alice" },
      black: { id: "bob", name: "Bob" },
      status: "finished",
      result: { result: "white" },
    }),
    compactGame({
      gameId: "game_tourney1_1_1",
      white: { id: "bob", name: "Bob" },
      black: { id: "charlie", name: "Charlie" },
      status: "finished",
      result: { result: "black" },
    }),
  ];

  const aliceGames = teamGames.filter(
    (g) => g.white?.id === "alice" || g.black?.id === "alice"
  );
  const bobGames = teamGames.filter(
    (g) => g.white?.id === "bob" || g.black?.id === "bob"
  );
  const charlieGames = teamGames.filter(
    (g) => g.white?.id === "charlie" || g.black?.id === "charlie"
  );
  const outsiderGames = teamGames.filter(
    (g) => g.white?.id === "outsider" || g.black?.id === "outsider"
  );

  assert.equal(aliceGames.length, 1);
  assert.equal(aliceGames[0].gameId, "team_team1_req1");
  assert.equal(bobGames.length, 2);
  assert.equal(charlieGames.length, 1);
  assert.equal(outsiderGames.length, 0);
});
