// Local SQLite stand-in for the Supabase REST calls that server.js makes.
// Used only when SUPABASE_URL is not set.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const sampleTransactions = [
  { date: "2026-12-01", merchant: "Woolworths", amount: 64.2 },
  { date: "2026-12-02", merchant: "Campus Cafe", amount: 5.5 },
  { date: "2026-12-03", merchant: "Translink", amount: 12 },
  { date: "2026-12-04", merchant: "Spotify", amount: 13.99 },
  { date: "2026-12-05", merchant: "Uber Eats", amount: 28.4 },
  { date: "2026-12-06", merchant: "Kmart", amount: 41 }
];

export function openLocalDb(path, transactionsTable = "transactions") {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE IF NOT EXISTS rows (tbl TEXT, id TEXT, data TEXT, PRIMARY KEY (tbl, id))");

  const all = (tbl) => db.prepare("SELECT data FROM rows WHERE tbl = ? ORDER BY rowid").all(tbl).map((r) => JSON.parse(r.data));
  const put = (tbl, id, row) =>
    db.prepare("INSERT INTO rows VALUES (?, ?, ?) ON CONFLICT (tbl, id) DO UPDATE SET data = excluded.data").run(tbl, String(id), JSON.stringify(row));

  if (!all(transactionsTable).length) {
    sampleTransactions.forEach((t, i) => put(transactionsTable, i + 1, { id: i + 1, ...t }));
  }

  return async function localFetch(url, options = {}) {
    const { pathname, searchParams } = new URL(url);
    const tbl = decodeURIComponent(pathname.split("/").pop());
    const filters = [...searchParams]
      .filter(([, value]) => value.startsWith("eq."))
      .map(([column, value]) => [column, value.slice(3)]);
    const matches = () => all(tbl).filter((row) => filters.every(([c, v]) => String(row[c]) === v));
    const method = options.method || "GET";
    const reply = (rows) => new Response(JSON.stringify(rows), { headers: { "content-type": "application/json" } });
    const body = options.body ? JSON.parse(options.body) : null;

    if (method === "GET") return reply(matches());

    if (method === "PATCH") {
      const updated = matches().map((row) => ({ ...row, ...body }));
      updated.forEach((row) => put(tbl, row.id ?? row.user_id, row));
      return reply(updated);
    }

    const key = searchParams.get("on_conflict") || "id";
    const saved = [].concat(body).map((item) => {
      const id = item[key] ?? randomUUID();
      const existing = all(tbl).find((row) => String(row[key]) === String(id));
      const row = { ...existing, ...item, [key]: id };
      put(tbl, id, row);
      return row;
    });
    return reply(saved);
  };
}
