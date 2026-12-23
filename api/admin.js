import { list } from "@vercel/blob";
import { slots } from "../lib/exams.js";
import { isAdmin, json, readOpen, writeOpen } from "../lib/server.js";

export async function GET(request) {
  if (!isAdmin(request)) return json({ error: "login required" }, 401);
  const files = [];
  let cursor;
  do {
    const page = await list({ prefix: "2027-1/", limit: 1000, cursor });
    for (const b of page.blobs) files.push({ pathname: b.pathname, size: b.size, uploadedAt: b.uploadedAt });
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return json({ open: await readOpen(), files });
}

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: "login required" }, 401);
  const { open } = await request.json().catch(() => ({}));
  if (!Array.isArray(open) || !open.every((id) => slots.some((s) => s.id === id))) {
    return json({ error: "invalid" }, 400);
  }
  await writeOpen(open);
  return json({ open });
}
