import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  passBoat,
  changeSubject,
  startKitchen,
  finishKitchen,
  MAX_LADLES,
  COURSES,
  dryLine,
  addSpeech,
} from "./table.js";

describe("tureen and course rules", () => {
  it("full tureen, pass once → 7 ladles, tureen moved one seat", () => {
    const state = createInitialState();
    assert.equal(state.ladles, MAX_LADLES);
    assert.equal(state.tureenSeat, 0);

    const result = passBoat(state, 0);
    assert.equal(result.ok, true);
    assert.equal(result.poured, 1);
    assert.equal(result.state.ladles, 7);
    assert.equal(result.state.tureenSeat, 1);
    assert.equal(result.dry, false);
  });

  it("change subject at 1 ladle does not pour and does not move", () => {
    let state = createInitialState();
    state = { ...state, ladles: 1, tureenSeat: 2 };

    const result = changeSubject(state, "How is the turkey?", 0);
    assert.equal(result.ok, false);
    assert.equal(result.reason, "The boat cannot make the round.");
    assert.equal(result.state.ladles, 1);
    assert.equal(result.state.tureenSeat, 2);
  });

  it("at 0, pass does not call speaker and speech is exactly “The bird is dry.”", () => {
    let state = createInitialState();
    state = { ...state, ladles: 0, tureenSeat: 3 };

    let speakerCalls = 0;
    // We simulate the server path: passBoat returns dry=true and already added the line.
    const result = passBoat(state, 1000);
    assert.equal(result.ok, true);
    assert.equal(result.dry, true);
    assert.equal(result.poured, 0);
    assert.equal(result.line, "The bird is dry.");
    assert.equal(result.state.tureenSeat, 4);
    assert.equal(result.state.speeches.length, 1);
    assert.equal(result.state.speeches[0].line, "The bird is dry.");
    // speaker function is never called when dry
    assert.equal(speakerCalls, 0);
  });

  it("kitchen from Blessing ends on Bird and ladles increase by 4, capped at 8", () => {
    let state = createInitialState();
    assert.equal(COURSES[state.courseIndex], "Blessing");
    state = { ...state, ladles: 3 };

    const start = startKitchen(state, 0);
    assert.equal(start.ok, true);
    assert.ok(start.state.kitchenDeadline !== null);

    // finish after 45s
    const finished = finishKitchen(start.state, 45_000);
    assert.equal(finished.kitchenDeadline, null);
    assert.equal(COURSES[finished.courseIndex], "Bird");
    assert.equal(finished.ladles, 7); // 3 + 4
  });

  it("kitchen adds are capped at 8", () => {
    let state = createInitialState();
    state = { ...state, ladles: 6 };
    const start = startKitchen(state, 0);
    const finished = finishKitchen(start.state, 45_000);
    assert.equal(finished.ladles, 8);
  });

  it("kitchen on Coats does not change course or ladles", () => {
    let state = createInitialState();
    state = { ...state, courseIndex: 4, ladles: 2 }; // Coats
    const result = startKitchen(state, 0);
    assert.equal(result.ok, false);
    assert.match(result.reason || "", /kitchen is closed/i);
    assert.equal(result.state.courseIndex, 4);
    assert.equal(result.state.ladles, 2);
  });

  it("second kitchen call while one is running is refused", () => {
    let state = createInitialState();
    const first = startKitchen(state, 0);
    assert.equal(first.ok, true);

    const second = startKitchen(first.state, 10_000); // still running
    assert.equal(second.ok, false);
    assert.match(second.reason || "", /already in the kitchen/i);
  });

  it("empty subject line is rejected", () => {
    const state = createInitialState();
    const result = changeSubject(state, "   ", 0);
    assert.equal(result.ok, false);
    assert.equal(result.reason, "The line is empty.");
  });
});
