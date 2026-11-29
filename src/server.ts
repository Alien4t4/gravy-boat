import http from "node:http";
import { URL } from "node:url";
import { loadTable, saveTable } from "./store.js";
import {
  TableState,
  passBoat,
  changeSubject,
  startKitchen,
  finishKitchen,
  addSpeech,
  renameCard,
  publicTable,
  dryLine,
} from "./table.js";
import { speakWithModel } from "./speak.js";
import { renderPage } from "./page.js";

let table: TableState = loadTable();
let chain: Promise<void> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function json(res: http.ServerResponse, status: number, body: unknown) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(data),
  });
  res.end(data);
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host}`);
  const method = req.method || "GET";
  const now = Date.now();

  // Always apply finished kitchen on read/write
  table = finishKitchen(table, now);

  try {
    if (method === "GET" && url.pathname === "/") {
      const html = renderPage();
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    if (method === "GET" && url.pathname === "/table") {
      json(res, 200, publicTable(table, now));
      return;
    }

    if (method === "POST" && url.pathname === "/pass") {
      await withLock(async () => {
        table = finishKitchen(table, Date.now());
        const result = passBoat(table, Date.now());
        if (!result.ok) {
          json(res, 200, { ok: false, reason: result.reason });
          return;
        }
        table = result.state;
        if (result.dry) {
          // already added the dry line inside passBoat
          saveTable(table);
          json(res, 200, { ok: true, dry: true });
          return;
        }
        // speak
        const line = await speakWithModel(result.speakerSeat, table);
        table = addSpeech(table, result.speakerSeat, line, Date.now());
        saveTable(table);
        json(res, 200, { ok: true });
      });
      return;
    }

    if (method === "POST" && url.pathname === "/subject") {
      const raw = await readBody(req);
      let line = "";
      try {
        const body = JSON.parse(raw || "{}");
        line = body.line ?? "";
      } catch {
        json(res, 400, { ok: false, reason: "Bad JSON." });
        return;
      }

      await withLock(async () => {
        table = finishKitchen(table, Date.now());
        const result = changeSubject(table, line, Date.now());
        if (!result.ok) {
          json(res, 200, { ok: false, reason: result.reason });
          return;
        }
        table = result.state;
        // host line already in speeches; now answer from seat 1
        const answerLine = await speakWithModel(
          result.answerSeat,
          table,
          result.hostLine
        );
        table = addSpeech(table, result.answerSeat, answerLine, Date.now());
        // move tureen to the answerer
        table = { ...table, tureenSeat: result.answerSeat };
        saveTable(table);
        json(res, 200, { ok: true });
      });
      return;
    }

    if (method === "POST" && url.pathname === "/kitchen") {
      await withLock(async () => {
        table = finishKitchen(table, Date.now());
        const result = startKitchen(table, Date.now());
        if (!result.ok) {
          json(res, 200, { ok: false, reason: result.reason });
          return;
        }
        table = result.state;
        saveTable(table);
        json(res, 200, { ok: true });
      });
      return;
    }

    if (method === "POST" && url.pathname === "/card") {
      const raw = await readBody(req);
      let seat = 0;
      let name = "";
      try {
        const body = JSON.parse(raw || "{}");
        seat = Number(body.seat);
        name = body.name ?? "";
      } catch {
        json(res, 400, { ok: false, reason: "Bad JSON." });
        return;
      }

      await withLock(async () => {
        const result = renameCard(table, seat, name);
        if (!result.ok) {
          json(res, 200, { ok: false, reason: result.reason });
          return;
        }
        table = result.state;
        saveTable(table);
        json(res, 200, { ok: true });
      });
      return;
    }

    json(res, 404, { error: "Not found" });
  } catch (err) {
    console.error(err);
    json(res, 500, { error: "Server error" });
  }
});

const port = Number(process.env.PORT) || 8080;
server.listen(port, "0.0.0.0", () => {
  console.log(`Gravy Boat listening on ${port}`);
});
