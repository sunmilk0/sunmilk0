import { handleUpload } from "@vercel/blob/client";
import { maxBytes, slotOf } from "../lib/exams.js";
import { json, readOpen } from "../lib/server.js";

export async function GET() {
  return json({ open: await readOpen() });
}

export async function POST(request) {
  try {
    const result = await handleUpload({
      body: await request.json(),
      request,
      onBeforeGenerateToken: async (pathname) => {
        const slot = slotOf(pathname);
        if (!slot) throw new Error("invalid submission");
        if (!(await readOpen()).includes(slot)) throw new Error("submission closed");
        return {
          // 모든 파일을 일반 데이터로만 저장해 브라우저에서 실행되지 않게 합니다.
          allowedContentTypes: ["application/octet-stream"],
          maximumSizeInBytes: maxBytes,
          addRandomSuffix: true,
          validUntil: Date.now() + 30 * 60_000,
        };
      },
    });
    return json(result);
  } catch (error) {
    console.error("upload refused:", error.message);
    return json({ error: "refused" }, 400);
  }
}
