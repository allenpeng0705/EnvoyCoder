use std::time::Duration;

use serde::Serialize;
use tauri::AppHandle;

const DEFAULT_RELEASES_PAGE: &str = "https://github.com/allenpeng0705/EnvoyCoder/releases";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateCheck {
  pub current: String,
  pub latest: Option<String>,
  pub update_available: bool,
  pub releases_url: String,
  pub check_error: Option<String>,
}

fn parse_version_parts(tag: &str) -> Vec<u32> {
  let s = tag.trim().trim_start_matches(['v', 'V']);
  let main = s.split(|c| c == '-' || c == '+').next().unwrap_or(s);
  main
    .split('.')
    .map(|p| p.parse::<u32>().unwrap_or(0))
    .collect()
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
    .filter(|s| !s.trim().is_empty())
    .unwrap_or_else(|| "allenpeng0705/EnvoyCoder".to_string())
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
    .unwrap_or_else(|| DEFAULT_RELEASES_PAGE.to_string());
  Ok((tag, page))
}

#[tauri::command]
pub fn app_product_version(app: AppHandle) -> String {
  app.package_info().version.to_string()
}

#[tauri::command]
pub fn check_app_update(app: AppHandle) -> AppUpdateCheck {
  let current = app.package_info().version.to_string();
  let releases_url = DEFAULT_RELEASES_PAGE.to_string();
  if std::env::var("ENVOYDEV_SKIP_APP_UPDATE")
    .ok()
    .is_some_and(|v| matches!(v.trim(), "1" | "true" | "yes"))
  {
    return AppUpdateCheck {
      current,
      latest: None,
      update_available: false,
      releases_url,
      check_error: Some("disabled".to_string()),
    };
  }
  let repo = github_repo();
  match fetch_latest_release_tag(&repo) {
    Ok((tag, page)) => {
      let latest_display = tag.trim().trim_start_matches(['v', 'V']).to_string();
      let update_available = version_is_older(&current, &tag);
      AppUpdateCheck {
        current,
        latest: Some(latest_display),
        update_available,
        releases_url: page,
        check_error: None,
      }
    }
    Err(err) => AppUpdateCheck {
      current,
      latest: None,
      update_available: false,
      releases_url,
      check_error: Some(err),
    },
  }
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