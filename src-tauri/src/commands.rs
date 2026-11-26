use serde::Serialize;
use std::path::{Path, PathBuf};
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

fn unique_output_path(source_path: &str, target_ext: &str) -> PathBuf {
    let source = Path::new(source_path);
    let parent = source.parent().unwrap_or_else(|| Path::new("."));
    let stem = source
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("converted");
    let ext = target_ext.trim_start_matches('.').to_lowercase();

    let candidate = parent.join(format!("{stem}.{ext}"));
    if !candidate.exists() && candidate != source {
        return candidate;
    }

    let mut counter = 1u32;
    loop {
        let numbered = parent.join(format!("{stem} ({counter}).{ext}"));
        if !numbered.exists() {
            return numbered;
        }
        counter += 1;
    }
}

#[tauri::command]
pub fn get_launch_request(state: State<'_, AppState>) -> Option<LaunchConversionRequest> {
    state.launch_request.lock().ok()?.take()
}

#[tauri::command]
pub fn read_file_bytes(path: String) -> Result<Response, String> {
    let bytes = std::fs::read(&path).map_err(|e| format!("Failed to read {path}: {e}"))?;
    Ok(Response::new(bytes))
}

#[tauri::command]
pub fn save_converted_file(
    source_path: String,
    target_ext: String,
    data: Vec<u8>,
) -> Result<String, String> {
    let out_path = unique_output_path(&source_path, &target_ext);
    std::fs::write(&out_path, &data)
        .map_err(|e| format!("Failed to write {}: {e}", out_path.display()))?;
    Ok(out_path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}
