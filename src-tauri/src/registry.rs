use crate::formats::{ext_targets, CATEGORIES};

#[cfg(windows)]
pub fn register_shift_context_menu() -> std::io::Result<()> {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    const ROOT: &str = "Software\\Classes";

    let exe_path = std::env::current_exe()?;
    let exe = exe_path.to_string_lossy();
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    for category in ["Video", "Image", "Audio", "Document", "MIDI", "SoundFont"] {
        let _ = hkcu.delete_subkey_all(format!(
            "{ROOT}\\Shift.ContextMenu.Formats.{category}"
        ));
    }
    for (_, extensions, _) in CATEGORIES {
        for extension in extensions {
            let _ = hkcu.delete_subkey_all(format!(
                "{ROOT}\\Shift.ContextMenu.Ext{extension}"
            ));
        }
    }

    for (_, extensions, cat_formats) in CATEGORIES {
        for extension in extensions {
            let ext_key = format!("Shift.ContextMenu.Ext{extension}");
            let shell_path = format!("{ROOT}\\{ext_key}\\shell");
            let shell = hkcu.create_subkey(&shell_path)?.0;

            let targets: &[&str] = ext_targets(extension).unwrap_or(cat_formats);

            for format in targets {
                let verb = shell.create_subkey(format)?.0;
                verb.set_value("MUIVerb", format)?;
                let cmd = verb.create_subkey("command")?.0;
                cmd.set_value("", &format!("\"{exe}\" --convert {format} \"%1\""))?;
            }

            let menu_path =
                format!("{ROOT}\\SystemFileAssociations\\{extension}\\shell\\Shift");
            let menu = hkcu.create_subkey(&menu_path)?.0;
            menu.set_value("MUIVerb", &"Shift")?;
            menu.set_value("ExtendedSubCommandsKey", &ext_key.as_str())?;
        }
    }

    Ok(())
}

#[cfg(not(windows))]
pub fn register_shift_context_menu() -> std::io::Result<()> {
    Ok(())
}

#[cfg(windows)]
pub fn unregister_shift_context_menu() -> std::io::Result<()> {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    const ROOT: &str = "Software\\Classes";
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    for (_, extensions, _) in CATEGORIES {
        for extension in extensions {
            let _ = hkcu.delete_subkey_all(format!(
                "{ROOT}\\Shift.ContextMenu.Ext{extension}"
            ));
            let _ = hkcu.delete_subkey_all(format!(
                "{ROOT}\\SystemFileAssociations\\{extension}\\shell\\Shift"
            ));
        }
    }
    for category in ["Video", "Image", "Audio", "Document", "MIDI", "SoundFont"] {
        let _ = hkcu.delete_subkey_all(format!(
            "{ROOT}\\Shift.ContextMenu.Formats.{category}"
        ));
    }

    Ok(())
}

#[cfg(not(windows))]
pub fn unregister_shift_context_menu() -> std::io::Result<()> {
    Ok(())
}

#[cfg(windows)]
pub fn is_context_menu_registered() -> bool {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    hkcu.open_subkey(
        "Software\\Classes\\Shift.ContextMenu.Ext.png\\shell\\JPG\\command",
    )
    .is_ok()
}

#[cfg(not(windows))]
pub fn is_context_menu_registered() -> bool {
    false
}

#[cfg(windows)]
pub fn register_startup() -> std::io::Result<()> {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    let exe_path = std::env::current_exe()?;
    let exe = exe_path.to_string_lossy();
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let (run_key, _) =
        hkcu.create_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Run")?;
    run_key.set_value("Shift", &format!("\"{exe}\""))?;
    Ok(())
}

#[cfg(not(windows))]
pub fn register_startup() -> std::io::Result<()> {
    Ok(())
}

#[cfg(windows)]
pub fn unregister_startup() -> std::io::Result<()> {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    if let Ok(run_key) = hkcu.open_subkey_with_flags(
        "Software\\Microsoft\\Windows\\CurrentVersion\\Run",
        winreg::enums::KEY_WRITE,
    ) {
        let _ = run_key.delete_value("Shift");
    }
    Ok(())
}

#[cfg(not(windows))]
pub fn unregister_startup() -> std::io::Result<()> {
    Ok(())
}

#[cfg(windows)]
pub fn is_startup_registered() -> bool {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    hkcu.open_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Run")
        .and_then(|k| k.get_value::<String, _>("Shift"))
        .is_ok()
}

#[cfg(not(windows))]
pub fn is_startup_registered() -> bool {
    false
}
