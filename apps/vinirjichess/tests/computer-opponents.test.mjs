import assert from "node:assert/strict";
import { test } from "node:test";
import {
  COMPUTER_OPPONENTS,
  computerOpponent,
  computerSeat,
  displayComputerOpponentName,
  displayComputerOpponentPhoto,
  isComputerLevel,
  isGenericEngineName,
} from "../src/lib/computerOpponents.ts";

test("each level has a person name and a hosted illustrated avatar", () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const bot = computerOpponent(level);
    assert.equal(bot.level, level);
    assert.match(bot.name, /^[A-Z][A-Za-z]+$/);
    assert.match(bot.photoURL, /^https:\/\/api\.dicebear\.com\/9\.x\/adventurer\/png\?/);
    assert.equal(COMPUTER_OPPONENTS[level], bot);
  }
});

test("learning-path levels 1–4 use Mira, Nova, Kai, Reed", () => {
  assert.deepEqual(
    [1, 2, 3, 4].map((level) => computerOpponent(level).name),
    ["Mira", "Nova", "Kai", "Reed"],
  );
});

test("unknown levels fall back to level 1", () => {
  assert.equal(computerOpponent(0).level, 1);
  assert.equal(computerOpponent(9).name, COMPUTER_OPPONENTS[1].name);
  assert.equal(isComputerLevel(3), true);
  assert.equal(isComputerLevel(5), true);
  assert.equal(isComputerLevel(7), false);
});

test("saved seats keep id computer and include name plus photo", () => {
  const seat = computerSeat(2);
  assert.equal(seat.id, "computer");
  assert.equal(seat.name, "Nova");
  assert.equal(seat.photoURL, COMPUTER_OPPONENTS[2].photoURL);
});

test("legacy Chess engine names map to the person for that level", () => {
  assert.equal(isGenericEngineName("Chess engine level 3"), true);
  assert.equal(isGenericEngineName("computer"), true);
  assert.equal(isGenericEngineName("Kai"), false);
  assert.equal(displayComputerOpponentName("Chess engine level 3", 3), "Kai");
  assert.equal(displayComputerOpponentName("Mira", 4), "Mira");
});

test("missing photos use the illustrated avatar for that person", () => {
  assert.equal(
    displayComputerOpponentPhoto(undefined, "Chess engine level 1", 1),
    COMPUTER_OPPONENTS[1].photoURL,
  );
  assert.equal(
    displayComputerOpponentPhoto("https://example.com/a.png", "Nova", 2),
    "https://example.com/a.png",
  );
});
