import { downloadZip } from "client-zip";
import { slots, term } from "../lib/exams.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const time = (iso) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
};
// "학번_이름-무작위문자.확장자"를 나눕니다.
const parse = (f) => {
  const m = /^(\d+)_(.+)-[A-Za-z0-9]{20,}\.(\w+)$/.exec(f.pathname.split("/").pop());
  const [, number, name, ext] = m ?? [null, "", f.pathname.split("/").pop(), ""];
  const at = time(f.uploadedAt);
  return { ...f, number, name, at, saveAs: `${number}_${name}_${at.replace(/[-:]/g, "").replace(" ", "_")}.${ext}` };
};
const link = (f) => `/api/file?${new URLSearchParams({ path: f.pathname, name: f.saveAs })}`;
const save = (blob, name) => {
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
};

let open = [];
$("title").textContent = `${term} 제출 확인`;

async function load() {
  const res = await fetch("/api/admin");
  $("login").hidden = res.status !== 401;
  $("panel").hidden = !res.ok;
  if (!res.ok) {
    if (res.status !== 401) $("message").textContent = "목록을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
    return;
  }
  $("message").textContent = "";
  const data = await res.json();
  open = data.open;
  $("list").replaceChildren(...slots.map((s) => section(s, data.files)));
}

async function toggle(id, button) {
  button.disabled = true;
  const next = open.includes(id) ? open.filter((x) => x !== id) : [...open, id];
  const res = await fetch("/api/admin", { method: "POST", body: JSON.stringify({ open: next }) });
  if (!res.ok) $("message").textContent = "접수 상태를 바꾸지 못했습니다. 다시 시도해 주세요.";
  else await load();
  button.disabled = false;
}

async function zip(title, files, button) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "준비 중";
  try {
    const used = new Set();
    const inputs = [];
    for (const f of files) {
      const res = await fetch(link(f));
      if (!res.ok) throw new Error(f.pathname);
      let name = f.saveAs;
      for (let n = 2; used.has(name); n++) name = f.saveAs.replace(/(\.\w*)$/, `_${n}$1`);
      used.add(name);
      inputs.push({ name, lastModified: new Date(f.uploadedAt), input: await res.blob() });
    }
    save(await downloadZip(inputs).blob(), `${title}.zip`);
  } catch {
    $("message").textContent = "파일을 모두 받지 못했습니다. 다시 시도해 주세요.";
  }
  button.disabled = false;
  button.textContent = label;
}

function csv(title, files) {
  const rows = [["학번", "이름", "제출 시각", "파일"], ...files.map((f) => [f.number, f.name, f.at, f.saveAs])];
  const text = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(",")).join("\r\n");
  save(new Blob(["\ufeff" + text], { type: "text/csv" }), `${title} 제출 목록.csv`);
}

function section(slot, all) {
  const title = `${slot.course} ${slot.exam}`;
  const isOpen = open.includes(slot.id);
  const files = all.filter((f) => f.pathname.startsWith(`${slot.id}/`)).map(parse)
    .sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
  const switcher = el("button", { textContent: isOpen ? "접수 닫기" : "접수 열기" });
  switcher.onclick = () => toggle(slot.id, switcher);
  const box = el("section", {},
    el("h2", { textContent: title }),
    el("p", { textContent: `${isOpen ? "접수 중" : "접수 닫힘"}, 파일 ${files.length}개` }),
    el("div", { className: "actions" }, switcher));
  if (files.length) {
    const all = el("button", { textContent: "모두 받기" });
    all.onclick = () => zip(title, files, all);
    const table = el("button", { textContent: "목록 엑셀로 받기" });
    table.onclick = () => csv(title, files);
    box.querySelector(".actions").append(all, table);
    box.append(el("div", { className: "scroll" }, el("table", {},
      el("thead", {}, el("tr", {}, ...["학번", "이름", "제출 시각", "파일"].map((t) => el("th", { textContent: t })))),
      el("tbody", {}, ...files.map((f) => el("tr", {},
        el("td", { textContent: f.number }), el("td", { textContent: f.name }), el("td", { textContent: f.at }),
        el("td", {}, el("a", { href: link(f), textContent: "받기" }))))))));
  }
  return box;
}

$("login").onsubmit = async (event) => {
  event.preventDefault();
  const res = await fetch("/api/login", { method: "POST", body: JSON.stringify({ password: $("password").value }) });
  $("message").textContent = res.ok ? "" : res.status === 401 ? "비밀번호가 맞지 않습니다." : "로그인하지 못했습니다. 다시 시도해 주세요.";
  if (res.ok) load();
};
$("refresh").onclick = load;
load();
