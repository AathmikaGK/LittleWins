// Live check of the OpenAI key and model. Skipped when no key is set.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const envFile = new URL("../.env", import.meta.url);
const fileEnv = existsSync(envFile)
  ? Object.fromEntries([...readFileSync(envFile, "utf8").matchAll(/^\s*([A-Z_]+)\s*=\s*["']?([^"'\r\n]*)/gm)].map((m) => [m[1], m[2].trim()]))
  : {};
const key = process.env.OPENAI_API_KEY || fileEnv.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || fileEnv.OPENAI_MODEL || "gpt-4o-mini";

const googleKey = process.env.GOOGLE_API_KEY || fileEnv.GOOGLE_API_KEY;
const geminiModel = process.env.GEMINI_MODEL || fileEnv.GEMINI_MODEL || "gemini-3.5-flash-lite";

test("Google key works and the model is available", { skip: !googleKey && "GOOGLE_API_KEY is not set" }, async () => {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}`, {
    headers: { "x-goog-api-key": googleKey },
  });
  assert.equal(response.status, 200, `Google answered ${response.status} for model ${geminiModel}`);
});

test("OpenAI key works and the model is available", { skip: !key && "OPENAI_API_KEY is not set" }, async () => {
  const response = await fetch(`https://api.openai.com/v1/models/${model}`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  assert.equal(response.status, 200, `OpenAI answered ${response.status} for model ${model}`);
});
