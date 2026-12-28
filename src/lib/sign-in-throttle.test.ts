import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  clearSignInAttempts,
  MAX_ATTEMPTS,
  takeSignInAttempt,
  WINDOW_MS,
} from "@/lib/sign-in-throttle";

function useUp(email: string, now: number) {
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
    assert.equal(takeSignInAttempt(email, now), true);
  }
}

describe("sign-in throttle", () => {
  test("refuses once the attempts are used up, whatever the capitals", () => {
    useUp("a@example.test", 0);
    assert.equal(takeSignInAttempt("a@example.test", 1), false);
    assert.equal(takeSignInAttempt(" A@Example.test ", 1), false);
  });

  test("one account being guessed at does not block another", () => {
    useUp("b@example.test", 0);
    assert.equal(takeSignInAttempt("c@example.test", 1), true);
  });

  test("opens again after the window, and refusals do not extend it", () => {
    useUp("d@example.test", 0);
    assert.equal(takeSignInAttempt("d@example.test", WINDOW_MS - 1), false);
    assert.equal(takeSignInAttempt("d@example.test", WINDOW_MS), true);
  });

  test("a successful sign-in starts the count over", () => {
    useUp("e@example.test", 0);
    clearSignInAttempts("E@example.test");
    assert.equal(takeSignInAttempt("e@example.test", 1), true);
  });
});
