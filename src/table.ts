export type Course = "Blessing" | "Bird" | "Sides" | "Pie" | "Coats";

export const COURSES: Course[] = ["Blessing", "Bird", "Sides", "Pie", "Coats"];

export interface Seat {
  id: number; // 1-4
  name: string;
  obsession: string;
}

export interface Speech {
  seat: number | "host";
  name: string;
  line: string;
  at: number;
}

export interface TableState {
  courseIndex: number;
  ladles: number;
  tureenSeat: number; // 0 = host, 1-4 = relatives
  kitchenDeadline: number | null; // ms since epoch, or null
  cards: Seat[];
  speeches: Speech[];
}

export const MAX_LADLES = 8;
export const KITCHEN_SECONDS = 45;
export const KITCHEN_ADD = 4;

export const DEFAULT_CARDS: Seat[] = [
  {
    id: 1,
    name: "Marjorie",
    obsession:
      "The stuffing was in too long or not long enough. She will not pick one.",
  },
  {
    id: 2,
    name: "Dennis",
    obsession:
      "The television in the other room. He reports a score he is not watching.",
  },
  {
    id: 3,
    name: "Pearl",
    obsession: "Who is sitting next to whom, and why that is a mistake.",
  },
  {
    id: 4,
    name: "Cal",
    obsession: "Whether anyone has saved him a corner piece.",
  },
];

export function createInitialState(): TableState {
  return {
    courseIndex: 0,
    ladles: MAX_LADLES,
    tureenSeat: 0, // starts with host? Spec: moves one seat clockwise whenever someone speaks. Host is at near edge. Clockwise from host's left is seat 1.
    kitchenDeadline: null,
    cards: DEFAULT_CARDS.map((c) => ({ ...c })),
    speeches: [],
  };
}

export function getCourse(state: TableState): Course {
  return COURSES[state.courseIndex];
}

export function kitchenSecondsLeft(state: TableState, now: number): number {
  if (state.kitchenDeadline === null) return 0;
  const left = Math.ceil((state.kitchenDeadline - now) / 1000);
  return Math.max(0, left);
}

export function isKitchenRunning(state: TableState, now: number): boolean {
  return kitchenSecondsLeft(state, now) > 0;
}

/** Move tureen one seat clockwise: 0→1→2→3→4→0 */
export function nextSeat(current: number): number {
  return (current + 1) % 5;
}

export function seatName(state: TableState, seat: number): string {
  if (seat === 0) return "Host";
  const card = state.cards.find((c) => c.id === seat);
  return card?.name ?? `Seat ${seat}`;
}

export function dryLine(seat: number, state: TableState): string {
  // Spec: “The bird is dry.” for every seat including host.
  return "The bird is dry.";
}

export interface PassResult {
  ok: boolean;
  reason?: string;
  state: TableState;
  speakerSeat: number;
  poured: number;
  line?: string; // if dry or will be filled by speak
  dry: boolean;
}

export function passBoat(state: TableState, now: number): PassResult {
  if (isKitchenRunning(state, now)) {
    return {
      ok: false,
      reason: "Cal is still in the kitchen.",
      state,
      speakerSeat: state.tureenSeat,
      poured: 0,
      dry: false,
    };
  }

  const newSeat = nextSeat(state.tureenSeat);
  const dry = state.ladles <= 0;

  if (dry) {
    const nextState: TableState = {
      ...state,
      tureenSeat: newSeat,
      speeches: appendSpeech(state, newSeat, dryLine(newSeat, state), now),
    };
    return {
      ok: true,
      state: nextState,
      speakerSeat: newSeat,
      poured: 0,
      dry: true,
      line: dryLine(newSeat, state),
    };
  }

  const poured = 1;
  const nextState: TableState = {
    ...state,
    tureenSeat: newSeat,
    ladles: state.ladles - poured,
    // speech will be added after model call
  };
  return {
    ok: true,
    state: nextState,
    speakerSeat: newSeat,
    poured,
    dry: false,
  };
}

export interface SubjectResult {
  ok: boolean;
  reason?: string;
  state: TableState;
  hostLine: string;
  answerSeat: number;
  poured: number;
  dry: boolean;
}

export function changeSubject(
  state: TableState,
  line: string,
  now: number
): SubjectResult {
  if (isKitchenRunning(state, now)) {
    return {
      ok: false,
      reason: "Cal is still in the kitchen.",
      state,
      hostLine: line,
      answerSeat: 0,
      poured: 0,
      dry: false,
    };
  }

  const trimmed = (line ?? "").trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      reason: "The line is empty.",
      state,
      hostLine: "",
      answerSeat: 0,
      poured: 0,
      dry: false,
    };
  }
  if (trimmed.length > 280) {
    return {
      ok: false,
      reason: "The line is too long.",
      state,
      hostLine: trimmed,
      answerSeat: 0,
      poured: 0,
      dry: false,
    };
  }

  // Needs 2 ladles. If fewer than 2, refuse.
  if (state.ladles < 2) {
    return {
      ok: false,
      reason: "The boat cannot make the round.",
      state,
      hostLine: trimmed,
      answerSeat: 0,
      poured: 0,
      dry: state.ladles === 0,
    };
  }

  // Tureen moves to host, host's line is read, then next relative answers.
  // "the next relative (seat 1 if the host just spoke, otherwise the next clockwise relative)"
  // Since tureen moves to host, host just spoke, so answer is seat 1.
  const answerSeat = 1;
  const poured = 2;

  const afterHost: TableState = {
    ...state,
    tureenSeat: 0,
    ladles: state.ladles - poured,
    speeches: appendSpeech(state, 0, trimmed, now),
  };

  return {
    ok: true,
    state: afterHost,
    hostLine: trimmed,
    answerSeat,
    poured,
    dry: false,
  };
}

export interface KitchenResult {
  ok: boolean;
  reason?: string;
  state: TableState;
}

export function startKitchen(state: TableState, now: number): KitchenResult {
  if (isKitchenRunning(state, now)) {
    return {
      ok: false,
      reason: "Cal is already in the kitchen.",
      state,
    };
  }
  if (state.courseIndex >= COURSES.length - 1) {
    // Already on Coats
    return {
      ok: false,
      reason: "The kitchen is closed. We are on Coats.",
      state,
    };
  }

  const nextState: TableState = {
    ...state,
    kitchenDeadline: now + KITCHEN_SECONDS * 1000,
  };
  return { ok: true, state: nextState };
}

/** Called when kitchen timer finishes (or on read if past deadline). */
export function finishKitchen(state: TableState, now: number): TableState {
  if (state.kitchenDeadline === null) return state;
  if (now < state.kitchenDeadline) return state;

  // Advance one course, add 4 ladles capped at 8
  const nextCourse = Math.min(state.courseIndex + 1, COURSES.length - 1);
  const nextLadles = Math.min(state.ladles + KITCHEN_ADD, MAX_LADLES);

  return {
    ...state,
    courseIndex: nextCourse,
    ladles: nextLadles,
    kitchenDeadline: null,
  };
}

function appendSpeech(
  state: TableState,
  seat: number,
  line: string,
  now: number
): Speech[] {
  const name = seatName(state, seat);
  const speech: Speech = { seat, name, line, at: now };
  const next = [...state.speeches, speech];
  // keep last 12
  return next.slice(-12);
}

export function addSpeech(
  state: TableState,
  seat: number,
  line: string,
  now: number
): TableState {
  return {
    ...state,
    speeches: appendSpeech(state, seat, line, now),
  };
}

export function renameCard(
  state: TableState,
  seat: number,
  name: string
): { ok: boolean; reason?: string; state: TableState } {
  if (seat < 1 || seat > 4) {
    return { ok: false, reason: "Invalid seat.", state };
  }
  const trimmed = (name ?? "").trim();
  if (trimmed.length < 1 || trimmed.length > 24) {
    return { ok: false, reason: "Name must be 1–24 characters.", state };
  }
  const cards = state.cards.map((c) =>
    c.id === seat ? { ...c, name: trimmed } : c
  );
  return { ok: true, state: { ...state, cards } };
}

export function publicTable(state: TableState, now: number) {
  // Apply finished kitchen if needed
  const s = finishKitchen(state, now);
  return {
    course: getCourse(s),
    courseIndex: s.courseIndex,
    ladles: s.ladles,
    tureenSeat: s.tureenSeat,
    kitchenSecondsLeft: kitchenSecondsLeft(s, now),
    cards: s.cards.map((c) => ({ id: c.id, name: c.name })),
    speeches: s.speeches,
  };
}
