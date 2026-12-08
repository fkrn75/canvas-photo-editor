// copy-web.mjs — 데스크톱 앱에 넣을 웹 자산만 desktop/dist 로 복사한다.
// 웹 앱(저장소 루트)은 빌드 단계가 없으므로 복사만 하면 된다. 테스트·MCP 서버·문서 원본은 넣지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const dist = path.join(here, "dist");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const entry of ["editor.html", "css", "js", "icons", "docs/manual.html"]) {
  fs.cpSync(path.join(root, entry), path.join(dist, entry), { recursive: true });
}
// Tauri 는 index.html 을 기본 진입점으로 연다
fs.copyFileSync(path.join(root, "editor.html"), path.join(dist, "index.html"));
console.log(`웹 자산 복사 완료 → ${dist}`);
