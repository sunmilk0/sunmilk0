import { upload } from "@vercel/blob/client";
import { extensions, maxBytes, slotOf, slots, term } from "../lib/exams.js";

const $ = (id) => document.getElementById(id);
const say = (text, bad = false) => {
  $("status").textContent = text;
  $("status").classList.toggle("bad", bad);
};

$("title").textContent = `${term} 시험 제출`;
$("file").accept = extensions.map((e) => `.${e}`).join(",");

const res = await fetch("/api/upload").catch(() => null);
const open = res?.ok ? (await res.json()).open : null;
if (!open) {
  $("note").textContent = "제출 화면을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.";
} else if (!open.length) {
  $("note").textContent = "지금은 제출을 받는 시험이 없습니다.";
} else {
  $("note").textContent = "제출한 파일은 다른 학생에게 공개되지 않습니다.";
  for (const s of slots) if (open.includes(s.id)) $("slot").add(new Option(`${s.course} ${s.exam}`, s.id));
  $("form").hidden = false;
}

$("form").onsubmit = async (event) => {
  event.preventDefault();
  const file = $("file").files[0];
  const ext = file.name.split(".").pop().toLowerCase();
  if (!extensions.includes(ext)) return say(`이 형식은 낼 수 없습니다. 가능한 형식: ${extensions.join(", ")}`, true);
  if (!file.size) return say("빈 파일입니다. 파일을 다시 확인해 주세요.", true);
  if (file.size > maxBytes) return say("파일이 50MB를 넘습니다. 용량을 줄여 다시 제출해 주세요.", true);
  const name = $("name").value.normalize("NFC").trim();
  const pathname = `${$("slot").value}/${$("number").value.trim()}_${name}.${ext}`;
  if (!slotOf(pathname)) return say("학번은 숫자로만, 이름은 글자로만 적어 주세요.", true);

  const label = $("slot").selectedOptions[0].text;
  let busy = true;
  $("fields").disabled = true;
  say("올리는 중입니다. 창을 닫지 마세요.");
  try {
    await upload(pathname, file, {
      access: "private",
      handleUploadUrl: "/api/upload",
      contentType: "application/octet-stream",
      multipart: file.size > 8 * 1024 * 1024,
      // 진행률 알림은 업로드가 끝난 뒤에도 늦게 올 수 있습니다.
      onUploadProgress: ({ percentage }) => busy && say(`올리는 중입니다. 창을 닫지 마세요. ${Math.round(percentage)}%`),
    });
    busy = false;
    $("file").value = "";
    say(`제출되었습니다. ${label}, ${name}, ${file.name}`);
  } catch (error) {
    busy = false;
    console.error(error);
    say("제출하지 못했습니다. 접수가 끝났는지 확인하고 다시 시도해 주세요.", true);
  } finally {
    $("fields").disabled = false;
  }
};
