use serde::Serialize;
use std::path::Path;
use std::sync::Mutex;
use tauri::{ipc::Response, State};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchConversionRequest {
    pub file_path: String,
    pub target_format: String,
}

pub struct AppState {
    pub launch_request: Mutex<Option<LaunchConversionRequest>>,
}

pub fn parse_launch_args() -> Option<LaunchConversionRequest> {
    let args: Vec<String> = std::env::args().collect();
    let idx = args.iter().position(|a| a == "--convert")?;
    let target_format = args.get(idx + 1)?.trim().to_string();
    let file_path = args.get(idx + 2)?.trim().to_string();
    if target_format.is_empty() || file_path.is_empty() {
        return None;
    }
    Some(LaunchConversionRequest {
        file_path,
        target_format,
    })
}

#[tauri::command]
pub fn get_launch_request(state: State<'_, AppState>) -> Option<LaunchConversionRequest> {
    state.launch_request.lock().ok()?.take()
}

#[tauri::command]
pub fn read_file_bytes(path: String) -> Response {
    let bytes = std::fs::read(&path).unwrap_or_default();
    Response::new(bytes)
}

#[tauri::command]
pub fn save_converted_file(source_path: String, target_ext: String, data: Vec<u8>) -> String {
    let source = Path::new(&source_path);
    let parent = source.parent().unwrap_or_else(|| Path::new("."));
    let stem = source
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("converted");
    let ext = target_ext.trim_start_matches('.').to_lowercase();
    let out_path = parent.join(format!("{stem}.{ext}"));
    let _ = std::fs::write(&out_path, &data);
    out_path.to_string_lossy().to_string()
}

#[tauri::command]
pub fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}
