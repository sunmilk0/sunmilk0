// 과목을 추가하려면 courses에 한 줄을 더합니다. id는 영문 소문자로, 한번 쓰면 바꾸지 않습니다.
export const term = "2027학년도 1학기";
export const courses = [
  { id: "media", name: "미디어리터러시" },
  { id: "sponsorship", name: "스포츠스폰서십" },
  { id: "strategy", name: "스포츠경영전략" },
];
export const exams = [
  { id: "mid", name: "중간고사" },
  { id: "final", name: "기말고사" },
];
export const extensions = ["pdf", "hwp", "hwpx", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "jpg", "jpeg", "png", "heic", "zip"];
export const maxBytes = 50 * 1024 * 1024;

export const slots = courses.flatMap((c) =>
  exams.map((e) => ({ id: `2027-1/${c.id}/${e.id}`, course: c.name, exam: e.name })),
);

const filePattern = new RegExp(`^\\d{5,12}_[\\p{L}\\p{M} .'-]{1,40}\\.(${extensions.join("|")})$`, "u");

// 올바른 제출 경로면 해당 시험 id를, 아니면 null을 돌려줍니다.
export function slotOf(pathname) {
  const cut = pathname.lastIndexOf("/");
  const id = pathname.slice(0, cut);
  if (!slots.some((s) => s.id === id)) return null;
  return filePattern.test(pathname.slice(cut + 1)) ? id : null;
}
