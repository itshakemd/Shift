use crate::registry::{
    is_context_menu_registered, is_startup_registered, register_shift_context_menu,
    register_startup, unregister_shift_context_menu, unregister_startup,
};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    App, AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, Wry,
};

fn toggle_check_item(
    item: &CheckMenuItem<Wry>,
    currently_enabled: bool,
    enable: fn() -> std::io::Result<()>,
    disable: fn() -> std::io::Result<()>,
    label: &str,
) {
    let next_state = if currently_enabled {
        if let Err(e) = disable() {
            eprintln!("Failed to disable {label}: {e}");
            true
        } else {
            false
        }
    } else if let Err(e) = enable() {
        eprintln!("Failed to enable {label}: {e}");
        false
    } else {
        true
    };
    let _ = item.set_checked(next_state);
}

fn open_about_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("about") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        return;
    }

    let _ = WebviewWindowBuilder::new(
        app,
        "about",
        WebviewUrl::App("index.html?view=about".into()),
    )
    .title("About Shift")
    .inner_size(320.0, 300.0)
    .resizable(false)
    .maximizable(false)
    .minimizable(false)
    .center()
    .build();
}

pub fn setup_tray(app: &App) -> tauri::Result<()> {
    let toggle_item = CheckMenuItem::with_id(
        app,
        "toggle_context_menu",
        "Context Menu",
        true,
        is_context_menu_registered(),
        None::<&str>,
    )?;
    let startup_item = CheckMenuItem::with_id(
        app,
        "toggle_startup",
        "Launch at Startup",
        true,
        is_startup_registered(),
        None::<&str>,
    )?;
    let about_item = MenuItem::with_id(app, "about", "About", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let tray_menu = Menu::with_items(
        app,
        &[
            &toggle_item,
            &startup_item,
            &about_item,
            &separator,
            &quit_item,
        ],
    )?;

    let toggle_item_handle = toggle_item.clone();
    let startup_item_handle = startup_item.clone();
    let tray_icon = tauri::image::Image::from_bytes(include_bytes!("../../public/shift.png"))?;

    TrayIconBuilder::new()
        .tooltip("Shift")
        .icon(tray_icon)
        .menu(&tray_menu)
        .show_menu_on_left_click(true)
        .on_menu_event(move |app, event| match event.id.as_ref() {
            "toggle_context_menu" => toggle_check_item(
                &toggle_item_handle,
                is_context_menu_registered(),
                register_shift_context_menu,
                unregister_shift_context_menu,
                "context menu",
            ),
            "toggle_startup" => toggle_check_item(
                &startup_item_handle,
                is_startup_registered(),
                register_startup,
                unregister_startup,
                "startup",
            ),
            "about" => open_about_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;

    Ok(())
}
