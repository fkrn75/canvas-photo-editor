// desktop-update.js — 데스크톱 앱(Tauri)에서만 동작하는 자동 업데이트.
// 셸(desktop/src-tauri/src/main.rs)이 제공하는 update_check / update_install 명령을 부른다.
// 크롬 확장·정적 서버에서는 window.__TAURI__ 가 없으므로 아무것도 하지 않는다(네트워크 호출 0).

const invoke = () => globalThis.__TAURI__?.core?.invoke;

export function isDesktopApp() {
  return typeof invoke() === "function";
}

export class DesktopUpdater {
  constructor(app) {
    this.app = app;
    this.busy = false;
    // 시작 직후 화면이 다 그려진 뒤 조용히 확인한다(실패해도 알리지 않음 — 오프라인일 수 있다)
    if (isDesktopApp()) setTimeout(() => this.check({ silent: true }), 3000);
  }

  // silent: 새 버전이 없거나 확인에 실패하면 아무것도 띄우지 않는다(자동 확인용)
  async check({ silent = false } = {}) {
    if (!isDesktopApp() || this.busy) return;
    this.busy = true;
    try {
      if (!silent) this.app.status("업데이트 확인 중…");
      const info = await invoke()("update_check");
      if (info) this._offer(info);
      else if (!silent) this.app.dialogs.alert("업데이트", "최신 버전을 사용하고 있습니다.");
    } catch (err) {
      console.warn("[update] 확인 실패", err);
      if (!silent) this.app.dialogs.alert("업데이트", `업데이트를 확인하지 못했습니다.\n${err}`);
    } finally {
      this.busy = false;
    }
  }

  _offer(info) {
    const body = document.createElement("div");
    body.style.whiteSpace = "pre-line";
    const lines = [
      `새 버전 ${info.version}이(가) 나왔습니다. (현재 ${info.current})`,
      "설치하면 앱이 닫혔다가 새 버전으로 다시 열립니다.",
    ];
    if (this.app.dirty) lines.push("", "⚠ 저장하지 않은 작업이 있습니다. [나중에]를 누르고 먼저 저장하세요. 지금 설치하면 작업이 사라집니다.");
    if (info.notes) lines.push("", info.notes);
    body.textContent = lines.join("\n");
    this.app.dialogs.custom("업데이트", body, () => this._install(), null, "지금 설치");
    // 취소 버튼 문구를 "나중에"로
    const cancel = [...document.querySelectorAll(".dialog-backdrop")].pop()?.querySelector(".cancel");
    if (cancel) cancel.textContent = "나중에";
  }

  async _install() {
    this.app.status("업데이트 내려받는 중… 끝나면 앱이 다시 시작됩니다.");
    this.app.dirty = false; // 설치 프로그램이 창을 닫을 때 '나가기' 확인창이 막지 않도록
    try {
      await invoke()("update_install");
    } catch (err) {
      console.error("[update] 설치 실패", err);
      this.app.dialogs.alert("업데이트", `업데이트를 설치하지 못했습니다.\n${err}`);
    }
  }
}
