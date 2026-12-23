import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";
import { slots } from "./exams.js";

const SETTINGS = "settings.json";
const HOURS = 12;

export const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function readOpen() {
  const result = await get(SETTINGS, { access: "private", useCache: false });
  if (!result) return [];
  const { open } = await new Response(result.stream).json();
  return slots.map((s) => s.id).filter((id) => open.includes(id));
}

export async function writeOpen(open) {
  await put(SETTINGS, JSON.stringify({ open }), {
    access: "private",
    allowOverwrite: true,
    contentType: "application/json",
  });
}

const digest = (text) => createHash("sha256").update(text).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

function secret() {
  const value = process.env.ADMIN_PASSWORD;
  if (!value) throw new Error("ADMIN_PASSWORD is not set");
  return value;
}

const sign = (expires) => createHmac("sha256", secret()).update(`admin:${expires}`).digest("hex");

export const passwordOk = (input) => typeof input === "string" && same(input, secret());

export function sessionCookie() {
  const expires = Date.now() + HOURS * 3600_000;
  return `admin=${expires}.${sign(expires)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${HOURS * 3600}`;
}

export function isAdmin(request) {
  const match = /(?:^|;\s*)admin=(\d+)\.([0-9a-f]{64})/.exec(request.headers.get("cookie") ?? "");
  return Boolean(match) && Number(match[1]) > Date.now() && same(match[2], sign(match[1]));
}
