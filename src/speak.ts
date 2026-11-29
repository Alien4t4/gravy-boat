import { Course, Seat, Speech, TableState, dryLine } from "./table.js";

export type SpeakFn = (
  speakerSeat: number,
  state: TableState,
  hostLine?: string
) => Promise<string>;

const FALLBACK = "Still chewing.";

export function buildPrompt(
  course: Course,
  speaker: Seat | { name: string; obsession: string },
  lastSpeeches: Speech[],
  hostLine?: string
): string {
  const last = lastSpeeches
    .slice(-3)
    .map((s) => `${s.name}: ${s.line}`)
    .join("\n");

  let content = `Course: ${course}.
Speaker: ${speaker.name}. Obsession: ${speaker.obsession}
Last speeches:
${last || "(none yet)"}
`;

  if (hostLine) {
    content += `The host just said: "${hostLine}"
Respond as ${speaker.name} in at most two sentences, staying on the obsession, in character. Do not mention being a model, a policy, a budget, or a tool.`;
  } else {
    content += `Speak as ${speaker.name} in at most two sentences, staying on the obsession, in character. Do not mention being a model, a policy, a budget, or a tool.`;
  }

  return content;
}

export async function speakWithModel(
  speakerSeat: number,
  state: TableState,
  hostLine?: string
): Promise<string> {
  // dry path is handled outside; this is only called when ladles remain
  const url = process.env.GRAVY_MODEL_URL?.trim();
  const model = process.env.GRAVY_MODEL?.trim() || "grok-4.7";

  if (!url) {
    return FALLBACK;
  }

  const seat =
    speakerSeat === 0
      ? { name: "Host", obsession: "You are the host. You have no obsession." }
      : state.cards.find((c) => c.id === speakerSeat)!;

  const course = (["Blessing", "Bird", "Sides", "Pie", "Coats"] as const)[
    state.courseIndex
  ];

  const prompt = buildPrompt(course, seat, state.speeches, hostLine);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return FALLBACK;
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return FALLBACK;
    // keep it short
    return text.slice(0, 400);
  } catch {
    return FALLBACK;
  } finally {
    clearTimeout(timer);
  }
}

/** Used by tests to count calls. */
export function createCountingSpeaker(
  real: SpeakFn
): { fn: SpeakFn; calls: number } {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    fn: async (seat, state, hostLine) => {
      calls += 1;
      return real(seat, state, hostLine);
    },
  };
}
