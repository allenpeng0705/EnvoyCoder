//! The daemon around an in-app update: stopped before the app is replaced, and the
//! background service moved onto the new version at the next launch.

use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Condvar, Mutex, MutexGuard, OnceLock};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager};

use crate::{
    bundled_bin_dir, daemon_endpoint, daemon_pids_to_stop, is_alive, live_claim, open_daemon_log, prepend_path,
    product_state_dir, resolve_daemon_entry, resolve_node_exe, resolve_shared_home, stop_child, Supervisor,
    CLAIM_TIMEOUT,
};

static HELD: AtomicBool = AtomicBool::new(false);
/// Held while a daemon is being started, so stopping for an update cannot miss one.
static STARTING: Mutex<()> = Mutex::new(());
static REFRESH: OnceLock<(Mutex<bool>, Condvar)> = OnceLock::new();

const SERVICE_TIMEOUT: Duration = Duration::from_secs(120);

/// Take this before attaching to or starting the daemon.
pub fn enter() -> Result<MutexGuard<'static, ()>, String> {
    if let Some((done, wake)) = REFRESH.get() {
        let mut finished = done.lock().unwrap_or_else(|e| e.into_inner());
        while !*finished {
            finished = wake.wait(finished).unwrap_or_else(|e| e.into_inner());
        }
    }
    let guard = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    if HELD.load(Ordering::SeqCst) {
        return Err("EnvoyDev is installing an update.".to_string());
    }
    Ok(guard)
}

fn service_marker() -> PathBuf {
    product_state_dir().join("update-service")
}

pub fn stop(app: &AppHandle, current: &str) {
    let _guard = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    HELD.store(true, Ordering::SeqCst);
    let supervisor = app.state::<Supervisor>();
    let child = supervisor.child.lock().ok().and_then(|mut slot| slot.take());
    let claim = live_claim();
    if claim.as_ref().is_some_and(|claim| claim.managed_by == "service") {
        // The service runs from its own copy; the next launch moves it to the new version.
        let _ = std::fs::write(service_marker(), current);
    } else {
        let _ = std::fs::remove_file(service_marker());
    }
    for pid in daemon_pids_to_stop(child.as_ref().map(|child| child.id()), claim.as_ref()) {
        stop_child(pid);
        // SIGKILL is asynchronous; wait for the process to be gone.
        let deadline = Instant::now() + Duration::from_secs(2);
        while is_alive(pid) && Instant::now() < deadline {
            std::thread::sleep(Duration::from_millis(50));
        }
    }
    if let Some(mut child) = child {
        if is_alive(child.id()) {
            let _ = child.kill();
        }
        let _ = child.wait();
    }
}

pub fn restore(app: &AppHandle) {
    let _ = std::fs::remove_file(service_marker());
    HELD.store(false, Ordering::SeqCst);
    if let Err(err) = daemon_endpoint(app.state::<Supervisor>()) {
        eprintln!("app update: the daemon did not restart ({err})");
    }
}

fn needs_refresh(marker: &str, running: &str) -> bool {
    let previous = marker.trim();
    !previous.is_empty() && previous != running
}

fn run_service(action: &str) -> bool {
    let Ok(entry) = resolve_daemon_entry() else {
        return false;
    };
    let log = open_daemon_log();
    let log_err = log.as_ref().and_then(|file| file.try_clone().ok());
    let mut command = Command::new(resolve_node_exe());
    command
        .arg(entry)
        .args(["service", action])
        .env("ENVOYMESH_HOME", resolve_shared_home())
        .stdin(Stdio::null())
        .stdout(log.map(Stdio::from).unwrap_or_else(Stdio::null))
        .stderr(log_err.map(Stdio::from).unwrap_or_else(Stdio::null));
    if let Some(bin) = bundled_bin_dir() {
        command.env("ENVOYDEV_BUNDLED_BIN", &bin);
        command.env("PATH", prepend_path(&bin));
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    let Ok(mut child) = command.spawn() else {
        return false;
    };
    let deadline = Instant::now() + SERVICE_TIMEOUT;
    while Instant::now() < deadline {
        match child.try_wait() {
            Ok(Some(status)) => return status.success(),
            Ok(None) => std::thread::sleep(Duration::from_millis(100)),
            Err(_) => break,
        }
    }
    let _ = child.kill();
    let _ = child.wait();
    false
}

fn refresh_service(running: &str) {
    let previous = live_claim().map(|claim| claim.pid);
    // `service install` copies this bundle's daemon into the payload store and repoints the unit.
    let mut ok = run_service("install");
    // macOS restarts the job while installing; systemd and Task Scheduler need a restart.
    if ok && !cfg!(target_os = "macos") {
        ok = run_service("restart");
    }
    if !ok {
        eprintln!("app update: could not move the background service to {running}");
        return;
    }
    let deadline = Instant::now() + CLAIM_TIMEOUT;
    while Instant::now() < deadline {
        if live_claim().is_some_and(|claim| Some(claim.pid) != previous) {
            return;
        }
        std::thread::sleep(Duration::from_millis(100));
    }
}

/// After an update, put the background service on this version before any window connects.
pub fn refresh_service_after_update(running: String) {
    let marker = service_marker();
    let Ok(previous) = std::fs::read_to_string(&marker) else {
        return;
    };
    if !needs_refresh(&previous, &running) {
        let _ = std::fs::remove_file(&marker);
        return;
    }
    let gate = REFRESH.get_or_init(|| (Mutex::new(false), Condvar::new()));
    std::thread::spawn(move || {
        refresh_service(&running);
        let _ = std::fs::remove_file(&marker);
        let (done, wake) = gate;
        *done.lock().unwrap_or_else(|e| e.into_inner()) = true;
        wake.notify_all();
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn refreshes_the_service_only_after_a_version_change() {
        assert!(needs_refresh("0.6.3\n", "0.6.4"));
        assert!(!needs_refresh("0.6.4", "0.6.4"));
        assert!(!needs_refresh("", "0.6.4"));
    }
}
