import { json, passwordOk, sessionCookie } from "../lib/server.js";

export async function POST(request) {
  const { password } = await request.json().catch(() => ({}));
  if (!passwordOk(password)) return json({ error: "wrong password" }, 401);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie() });
}
