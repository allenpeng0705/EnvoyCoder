use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use serde::Serialize;
use tauri::utils::config::BundleType;
use tauri::utils::platform::bundle_type;
use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::{Update, UpdaterExt};

use crate::update_daemon;

const DEFAULT_REPO: &str = "allenpeng0705/EnvoyCoder";
const CHECK_TIMEOUT: Duration = Duration::from_secs(30);
const PROGRESS_EVENT: &str = "app-update-progress";

/// The update the last check offered, and its bytes once downloaded.
static PENDING: Mutex<Option<Pending>> = Mutex::new(None);
static INSTALLING: AtomicBool = AtomicBool::new(false);

struct Pending {
  update: Update,
  bytes: Option<Vec<u8>>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateCheck {
  pub current: String,
  pub latest: Option<String>,
  pub update_available: bool,
  /// The update can be downloaded and installed from inside the app.
  pub can_install: bool,
  pub releases_url: String,
  pub check_error: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateError {
  /// `download`, `install`, or `unavailable`.
  pub stage: &'static str,
  pub detail: String,
  /// The daemon was stopped and started again, so windows should reconnect.
  pub daemon_restarted: bool,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
  phase: &'static str,
  percent: Option<u8>,
}

/// `0-7-0`, the dashed form some releases were tagged with.
fn is_dashed_version(s: &str) -> bool {
  let parts: Vec<&str> = s.split('-').collect();
  parts.len() == 3 && parts.iter().all(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit()))
}

fn parse_version_parts(tag: &str) -> Vec<u32> {
  let s = tag.trim().trim_start_matches(['v', 'V']);
  if is_dashed_version(s) {
    return s.split('-').map(|p| p.parse::<u32>().unwrap_or(0)).collect();
  }
  let main = s.split(|c| c == '-' || c == '+').next().unwrap_or(s);
  main
    .split('.')
    .map(|p| p.parse::<u32>().unwrap_or(0))
    .collect()
}

fn display_version(tag: &str) -> String {
  let s = tag.trim().trim_start_matches(['v', 'V']);
  if is_dashed_version(s) {
    return s.replace('-', ".");
  }
  s.to_string()
}

fn version_is_older(current: &str, latest: &str) -> bool {
  let a = parse_version_parts(current);
  let b = parse_version_parts(latest);
  let len = a.len().max(b.len());
  for i in 0..len {
    let x = *a.get(i).unwrap_or(&0);
    let y = *b.get(i).unwrap_or(&0);
    if x < y {
      return true;
    }
    if x > y {
      return false;
    }
  }
  false
}

fn github_repo() -> String {
  std::env::var("ENVOYDEV_UPDATE_REPO")
    .or_else(|_| std::env::var("ENVOYCODER_UPDATE_REPO"))
    .ok()
    .map(|s| s.trim().to_string())
    .filter(|s| !s.is_empty())
    .unwrap_or_else(|| DEFAULT_REPO.to_string())
}

fn releases_page(repo: &str) -> String {
  format!("https://github.com/{repo}/releases")
}

fn http_agent() -> ureq::Agent {
  ureq::AgentBuilder::new()
    .timeout_connect(Duration::from_secs(8))
    .timeout_read(Duration::from_secs(12))
    .build()
}

fn fetch_latest_release_tag(repo: &str) -> Result<(String, String), String> {
  let url = format!("https://api.github.com/repos/{repo}/releases/latest");
  let agent = std::env::var("ENVOYDEV_UPDATE_USER_AGENT")
    .unwrap_or_else(|_| "EnvoyDev-Desktop".to_string());
  let response = http_agent()
    .get(&url)
    .set("Accept", "application/vnd.github+json")
    .set("User-Agent", &agent)
    .call()
    .map_err(|e| format!("request failed: {e}"))?;
  if !(200..300).contains(&response.status()) {
    return Err(format!("GitHub API status {}", response.status()));
  }
  let text = response
    .into_string()
    .map_err(|e| format!("read body: {e}"))?;
  let body: serde_json::Value =
    serde_json::from_str(&text).map_err(|e| format!("invalid JSON: {e}"))?;
  let tag = body
    .get("tag_name")
    .and_then(|v| v.as_str())
    .ok_or_else(|| "release missing tag_name".to_string())?
    .to_string();
  let page = body
    .get("html_url")
    .and_then(|v| v.as_str())
    .map(|s| s.to_string())
    .unwrap_or_else(|| releases_page(repo));
  Ok((tag, page))
}

/// The package file this copy of the app can install over itself, if any.
fn installable_suffix(os: &str, exe: &Path, bundle: Option<BundleType>, appimage: bool) -> Option<&'static str> {
  match os {
    "macos" => {
      let macos = exe.parent()?;
      let contents = macos.parent()?;
      let app = contents.parent()?;
      let bundled = macos.ends_with("MacOS")
        && contents.ends_with("Contents")
        && app.extension().is_some_and(|ext| ext == "app")
        && !exe.to_string_lossy().contains("/AppTranslocation/");
      bundled.then_some(".app.tar.gz")
    }
    "windows" => (bundle == Some(BundleType::Nsis)).then_some("-setup.exe"),
    "linux" => match bundle {
      Some(BundleType::Deb) => Some(".deb"),
      Some(BundleType::AppImage) if appimage => Some(".AppImage"),
      _ => None,
    },
    _ => None,
  }
}

fn can_install_in_place(download_path: &str) -> bool {
  if cfg!(debug_assertions) {
    return false;
  }
  let Ok(exe) = std::env::current_exe() else {
    return false;
  };
  let appimage = std::env::var_os("APPIMAGE").is_some_and(|value| !value.is_empty());
  installable_suffix(std::env::consts::OS, &exe, bundle_type(), appimage)
    .is_some_and(|suffix| download_path.ends_with(suffix))
}

async fn find_signed_update(app: &AppHandle, repo: &str) -> tauri_plugin_updater::Result<Option<Update>> {
  let mut builder = app.updater_builder().timeout(CHECK_TIMEOUT);
  if repo != DEFAULT_REPO {
    let url = tauri::Url::parse(&format!("{}/latest/download/latest.json", releases_page(repo)))?;
    builder = builder.endpoints(vec![url])?;
  }
  // Windows exits straight from the installer step; give the shell its usual cleanup.
  let handle = app.clone();
  builder = builder.on_before_exit(move || {
    crate::stop_daemon_for_exit(&handle);
    handle.cleanup_before_exit();
  });
  builder.build()?.check().await
}

fn remember(update: Update) {
  let mut pending = PENDING.lock().unwrap_or_else(|e| e.into_inner());
  if INSTALLING.load(Ordering::SeqCst) {
    return;
  }
  let same = pending
    .as_ref()
    .is_some_and(|p| p.update.signature == update.signature && p.bytes.is_some());
  if !same {
    *pending = Some(Pending { update, bytes: None });
  }
}

fn forget() {
  let mut pending = PENDING.lock().unwrap_or_else(|e| e.into_inner());
  if !INSTALLING.load(Ordering::SeqCst) {
    *pending = None;
  }
}

fn progress(app: &AppHandle, phase: &'static str, percent: Option<u8>) {
  let _ = app.emit(PROGRESS_EVENT, Progress { phase, percent });
}

#[tauri::command]
pub fn app_product_version(app: AppHandle) -> String {
  app.package_info().version.to_string()
}

#[tauri::command]
pub async fn check_app_update(app: AppHandle) -> AppUpdateCheck {
  let repo = github_repo();
  let mut result = AppUpdateCheck {
    current: app.package_info().version.to_string(),
    latest: None,
    update_available: false,
    can_install: false,
    releases_url: releases_page(&repo),
    check_error: None,
  };
  if std::env::var("ENVOYDEV_SKIP_APP_UPDATE")
    .ok()
    .is_some_and(|v| matches!(v.trim(), "1" | "true" | "yes"))
  {
    result.check_error = Some("disabled".to_string());
    return result;
  }

  match find_signed_update(&app, &repo).await {
    Ok(Some(update)) => {
      result.latest = Some(update.version.clone());
      result.update_available = true;
      result.can_install = can_install_in_place(update.download_url.path());
      if result.can_install {
        remember(update);
      } else {
        forget();
      }
      return result;
    }
    Ok(None) => {
      forget();
      result.latest = Some(result.current.clone());
      return result;
    }
    Err(err) => {
      // No latest.json, or nothing in it for this platform: fall back to the release list.
      eprintln!("app update: signed update unavailable ({err})");
      forget();
    }
  }

  let found = tauri::async_runtime::spawn_blocking(move || fetch_latest_release_tag(&repo))
    .await
    .unwrap_or_else(|e| Err(e.to_string()));
  match found {
    Ok((tag, page)) => {
      result.update_available = version_is_older(&result.current, &tag);
      result.latest = Some(display_version(&tag));
      result.releases_url = page;
    }
    Err(err) => result.check_error = Some(err),
  }
  result
}

/// Download the offered update, verify its signature, stop the daemon, install, and relaunch.
#[tauri::command]
pub async fn install_app_update(app: AppHandle, version: String) -> Result<(), AppUpdateError> {
  let unavailable = |detail: &str| AppUpdateError {
    stage: "unavailable",
    detail: detail.to_string(),
    daemon_restarted: false,
  };
  let Pending { update, bytes } = {
    let mut pending = PENDING.lock().unwrap_or_else(|e| e.into_inner());
    if INSTALLING.load(Ordering::SeqCst) {
      return Err(unavailable("an update is already being installed"));
    }
    let taken = match pending.take() {
      Some(p) if p.update.version == version => p,
      other => {
        *pending = other;
        return Err(unavailable("check for updates again"));
      }
    };
    INSTALLING.store(true, Ordering::SeqCst);
    taken
  };

  let bytes = match bytes {
    Some(bytes) => bytes,
    None => {
      progress(&app, "downloading", Some(0));
      let mut received: u64 = 0;
      let mut shown = Some(0);
      let downloaded = update
        .download(
          |chunk, total| {
            received += chunk as u64;
            let percent = total
              .filter(|t| *t > 0)
              .map(|t| (received.min(t) * 100 / t) as u8);
            if percent != shown {
              shown = percent;
              progress(&app, "downloading", percent);
            }
          },
          || {},
        )
        .await;
      match downloaded {
        Ok(bytes) => bytes,
        Err(err) => {
          *PENDING.lock().unwrap_or_else(|e| e.into_inner()) = Some(Pending { update, bytes: None });
          INSTALLING.store(false, Ordering::SeqCst);
          return Err(AppUpdateError {
            stage: "download",
            detail: err.to_string(),
            daemon_restarted: false,
          });
        }
      }
    }
  };

  progress(&app, "installing", None);
  let current = app.package_info().version.to_string();
  let handle = app.clone();
  let outcome = tauri::async_runtime::spawn_blocking(move || {
    update_daemon::stop(&handle, &current);
    match update.install(&bytes) {
      Ok(()) => {
        progress(&handle, "relaunching", None);
        handle.restart();
      }
      Err(err) => {
        update_daemon::restore(&handle);
        progress(&handle, "restored", None);
        *PENDING.lock().unwrap_or_else(|e| e.into_inner()) = Some(Pending {
          update,
          bytes: Some(bytes),
        });
        err.to_string()
      }
    }
  })
  .await;
  INSTALLING.store(false, Ordering::SeqCst);
  Err(AppUpdateError {
    stage: "install",
    detail: outcome.unwrap_or_else(|e| e.to_string()),
    daemon_restarted: true,
  })
}

/// Open http(s) URLs in the system browser (webview `target=_blank` is a no-op).
#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
  let trimmed = url.trim();
  if trimmed.is_empty() {
    return Err("empty url".into());
  }
  let lower = trimmed.to_ascii_lowercase();
  if !(lower.starts_with("https://") || lower.starts_with("http://")) {
    return Err("only http(s) URLs allowed".into());
  }
  if trimmed.bytes().any(|b| b <= 0x1f || matches!(b, b';' | b'"' | b'\\' | b'|')) {
    return Err("url contains disallowed characters".into());
  }

  #[cfg(target_os = "macos")]
  {
    std::process::Command::new("open")
      .arg(trimmed)
      .spawn()
      .map_err(|e| format!("open: {e}"))?;
  }
  #[cfg(target_os = "linux")]
  {
    std::process::Command::new("xdg-open")
      .arg(trimmed)
      .spawn()
      .map_err(|e| format!("xdg-open: {e}"))?;
  }
  #[cfg(target_os = "windows")]
  {
    std::process::Command::new("powershell.exe")
      .args([
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-Command",
        "Start-Process -FilePath $env:ENVOYDEV_OPEN_URL",
      ])
      .env("ENVOYDEV_OPEN_URL", trimmed)
      .spawn()
      .map_err(|e| format!("start: {e}"))?;
  }
  #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
  {
    return Err("open_external_url unsupported on this OS".into());
  }
  Ok(())
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn reads_dotted_and_dashed_tags() {
    assert_eq!(parse_version_parts("0.7.3"), vec![0, 7, 3]);
    assert_eq!(parse_version_parts("v0-7-0"), vec![0, 7, 0]);
    assert_eq!(parse_version_parts("1.2.3-beta.1"), vec![1, 2, 3]);
    assert_eq!(display_version("0-7-0"), "0.7.0");
    assert_eq!(display_version("1.2.3-beta.1"), "1.2.3-beta.1");
    assert!(version_is_older("0.6.3", "0-7-0"));
  }

  #[test]
  fn only_installed_copies_take_a_matching_package() {
    let app = Path::new("/Applications/App.app/Contents/MacOS/app");
    assert_eq!(installable_suffix("macos", app, None, false), Some(".app.tar.gz"));
    assert_eq!(installable_suffix("macos", Path::new("/repo/target/release/app"), None, false), None);
    let moved = Path::new("/private/var/folders/x/AppTranslocation/y/d/App.app/Contents/MacOS/app");
    assert_eq!(installable_suffix("macos", moved, None, false), None);

    let exe = Path::new("/opt/app");
    assert_eq!(installable_suffix("windows", exe, Some(BundleType::Nsis), false), Some("-setup.exe"));
    assert_eq!(installable_suffix("windows", exe, None, false), None);
    assert_eq!(installable_suffix("linux", exe, Some(BundleType::Deb), false), Some(".deb"));
    assert_eq!(installable_suffix("linux", exe, Some(BundleType::AppImage), true), Some(".AppImage"));
    assert_eq!(installable_suffix("linux", exe, Some(BundleType::AppImage), false), None);
    assert_eq!(installable_suffix("linux", exe, None, false), None);
  }
}
