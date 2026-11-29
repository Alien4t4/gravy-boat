import fs from "node:fs";
import path from "node:path";
import { TableState, createInitialState } from "./table.js";

const DATA_DIR = path.join(process.cwd(), "data");
const TABLE_PATH = path.join(DATA_DIR, "table.json");

export function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadTable(): TableState {
  ensureDataDir();
  if (!fs.existsSync(TABLE_PATH)) {
    const initial = createInitialState();
    saveTable(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(TABLE_PATH, "utf8");
    const data = JSON.parse(raw) as TableState;
    // basic shape check
    if (
      typeof data.courseIndex !== "number" ||
      typeof data.ladles !== "number" ||
      typeof data.tureenSeat !== "number" ||
      !Array.isArray(data.cards) ||
      !Array.isArray(data.speeches)
    ) {
      return createInitialState();
    }
    return data;
  } catch {
    return createInitialState();
  }
}

export function saveTable(state: TableState): void {
  ensureDataDir();
  const tmp = TABLE_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmp, TABLE_PATH);
}
