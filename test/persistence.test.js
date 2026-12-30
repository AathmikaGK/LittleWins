import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLocalDb } from "../db.js";

const dir = mkdtempSync(join(tmpdir(), "littlewins-"));
const DB_PATH = join(dir, "test.db");
const PORT = "8199";
const base = `http://localhost:${PORT}`;

async function startServer() {
  const child = spawn(process.execPath, ["server.js"], {
    env: { PATH: process.env.PATH, PORT, DB_PATH },
    stdio: ["ignore", "pipe", "inherit"]
  });
  await new Promise((done, fail) => {
    child.stdout.once("data", done);
    child.once("exit", () => fail(new Error("server did not start")));
  });
  return async () => {
    child.kill();
    await new Promise((done) => child.once("exit", done));
  };
}

async function call(path, method = "GET", body, token) {
  const response = await fetch(base + path, {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: body && JSON.stringify(body)
  });
  return { status: response.status, data: await response.json().catch(() => null) };
}

test("accounts, goals, quests and transactions survive a restart", async (t) => {
  let stop = await startServer();
  t.after(async () => {
    await stop();
    rmSync(dir, { recursive: true, force: true });
  });

  const account = { email: "test@example.test", password: "test-password-123" };
  assert.equal((await call("/api/auth/signup", "POST", { ...account, fullName: "Test User" })).status, 200);
  let token = (await call("/api/auth/login", "POST", account)).data.access_token;
  await call("/api/user-goals", "POST", { name: "Laptop", target: 1500, saved: 100 }, token);
  await call("/api/user-goals", "POST", { name: "Trip", target: 500, saved: 0 }, token);
  const before = (await call("/api/user-goals", "GET", null, token)).data.goals;

  const db = openLocalDb(DB_PATH);
  await db("http://local.db/rest/v1/quest", {
    method: "POST",
    body: JSON.stringify([{ id: "q1", quest_type: "daily", saving: 5, completion: false }])
  });
  assert.equal((await call("/api/quests/q1", "PATCH", { completion: true }, token)).status, 200);

  await stop();
  stop = await startServer();

  token = (await call("/api/auth/login", "POST", account)).data.access_token;
  const after = (await call("/api/user-goals", "GET", null, token)).data;
  assert.deepEqual(after.goals, before);
  assert.equal(after.totalSavedLittleWins, 5);
  const quest = await (await openLocalDb(DB_PATH)("http://local.db/rest/v1/quest?id=eq.q1")).json();
  assert.equal(quest[0].completion, true);
  assert.equal((await call("/api/transactions")).data.transactions.length, 6);

  await call(`/api/user-goals/${before[0].id}`, "DELETE", null, token);
  await stop();
  stop = await startServer();
  assert.equal((await call("/api/user-goals", "GET", null, token)).data.goals.length, 1);
});

test("private files are not served", async (t) => {
  const stop = await startServer();
  t.after(stop);
  for (const path of ["/data/littlewins.db", "/.gitignore", "/.env", "/local_users.json", "/%2e%2e/secret"]) {
    const response = await fetch(base + path);
    assert.ok([403, 404].includes(response.status), `${path} returned ${response.status}`);
  }
});
