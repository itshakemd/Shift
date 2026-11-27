mod commands;
mod formats;
mod registry;
mod tray;

use commands::{
    exit_app, get_launch_request, parse_launch_args, read_file_bytes, save_converted_file, AppState,
};
use registry::{register_shift_context_menu, register_startup};
use std::sync::Mutex;
use tray::setup_tray;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let launch_request = parse_launch_args();
    let is_conversion_launch = launch_request.is_some();

    tauri::Builder::default()
        .manage(AppState {
            launch_request: Mutex::new(launch_request),
        })
        .setup(move |app| {
            #[cfg(windows)]
            if let Err(error) = register_shift_context_menu() {
                eprintln!("Unable to register Shift context menu: {error}");
            }

            #[cfg(windows)]
            if !is_conversion_launch {
                if let Err(error) = register_startup() {
                    eprintln!("Unable to register Shift startup entry: {error}");
                }
            }

            setup_tray(app)?;
            Ok(())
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
