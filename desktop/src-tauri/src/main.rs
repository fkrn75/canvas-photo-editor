// Canvas Photo Editor 데스크톱 셸.
// 웹 앱을 WebView2 로 띄우고, 업데이트 확인·설치 명령 두 개를 웹 페이지에 제공한다.
// 언제 물어볼지(저장 안 한 작업이 있는지 등)는 웹 쪽(js/io/desktop-update.js)이 판단한다.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;

use serde_json::{json, Value};
use tauri::{AppHandle, State};
use tauri_plugin_updater::{Update, UpdaterExt};

// 확인 단계에서 찾은 업데이트를 설치 단계까지 보관한다
#[derive(Default)]
struct PendingUpdate(Mutex<Option<Update>>);

// 새 버전이 있으면 { version, current, notes } 를, 없으면 null 을 돌려준다
#[tauri::command]
async fn update_check(app: AppHandle, pending: State<'_, PendingUpdate>) -> Result<Value, String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    let found = updater.check().await.map_err(|e| e.to_string())?;
    let info = found.as_ref().map(|u| {
        json!({ "version": u.version, "current": u.current_version, "notes": u.body })
    });
    *pending.0.lock().unwrap() = found;
    Ok(info.unwrap_or(Value::Null))
}

// 확인해 둔 업데이트를 내려받아 설치하고 앱을 다시 시작한다.
// Windows 에서는 설치 프로그램이 앱을 닫고 설치한 뒤 새 버전을 실행한다.
#[tauri::command]
async fn update_install(app: AppHandle, pending: State<'_, PendingUpdate>) -> Result<(), String> {
    let update = pending.0.lock().unwrap().take().ok_or("확인된 업데이트가 없습니다.")?;
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    app.restart();
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(PendingUpdate::default())
        .invoke_handler(tauri::generate_handler![update_check, update_install])
        .run(tauri::generate_context!())
        .expect("Canvas Photo Editor 실행 실패");
}
