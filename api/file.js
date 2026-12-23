import { get } from "@vercel/blob";
import { isAdmin, json } from "../lib/server.js";

export async function GET(request) {
  if (!isAdmin(request)) return json({ error: "login required" }, 401);
  const params = new URL(request.url).searchParams;
  const pathname = params.get("path") ?? "";
  if (!pathname.startsWith("2027-1/")) return json({ error: "not found" }, 404);
  const result = await get(pathname, { access: "private" });
  if (result?.statusCode !== 200) return json({ error: "not found" }, 404);
  const name = params.get("name") || pathname.split("/").pop();
  return new Response(result.stream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16))}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
