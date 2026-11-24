mod commands;
mod formats;

use commands::{
    exit_app, get_launch_request, parse_launch_args, read_file_bytes, save_converted_file, AppState,
};
use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let launch_request = parse_launch_args();

    tauri::Builder::default()
        .manage(AppState {
            launch_request: Mutex::new(launch_request),
        })
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_launch_request,
            read_file_bytes,
            save_converted_file,
            exit_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
