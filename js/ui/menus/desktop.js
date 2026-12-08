// menus/desktop.js — 데스크톱 앱(Tauri)에서만 보이는 메뉴 항목
import { isDesktopApp } from "../../io/desktop-update.js";

export default function menus(app) {
  if (!isDesktopApp()) return {};
  return {
    "도움말": [
      { label: "업데이트 확인…", after: "AI 연결(MCP) 켜기/끄기", fn: () => app.updater.check() },
    ],
  };
}
