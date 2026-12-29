//! The Tauri shell: a window, and the lifecycle of the daemon behind it.
//!
//! ## Why the shell owns the daemon
//!
//! The desktop app is not just a window: it starts the daemon that serves *every* EnvoyDev window
//! and the paired phone, and it is the only process positioned to reap it. Four rules are carried
//! over from EnvoyMesh's shell, each of which cost it a bug:
//!
//!   1. **Quitting the app stops our daemon.** The claim file names the pid — the daemon this app
//!      started, including one an earlier launch left behind and this window only attached to.
//!      Stopping the app stops that pid, so the next open does not talk to yesterday's build.
//!      Never by port and never by process name: a stranger on 4770 is not ours. The claim's
//!      product check is what makes the pid ours.
//!   2. **A liveness answer must identify the process.** A health endpoint answering proves a server
//!      exists, not that it is ours — two products serving the same ports is exactly this family's
//!      situation. Here the identity check happens in the **window**, over the protocol
//!      (`coder.hello` carries an `instanceId` that must equal the one in our claim file), because
//!      the window is the half that speaks the protocol and the shell is the half that can read the
//!      file. Neither half is enough alone, so this module says which does what instead of
//!      pretending to do both.
//!   3. **The shared home is resolved, never guessed.** `ENVOYMESH_HOME`, then the per-OS default,
//!      then legacy adoption — the same rule as the node, so both apps agree where state lives.
//!   4. **One daemon per machine.** A second window attaches to the daemon already there; the claim
//!      file is the evidence, and a claim whose process is gone is stale and replaced.
//!
//! ## What the shell does *not* decide
//!
//! Where the daemon's code lives once the app is packaged is decided by the installer scripts
//! (`scripts/build-desktop.sh`, `scripts/build-desktop.ps1`, `scripts/build-linux.sh`): the bundle sits in
//! the app's resources, next to the Node runtime that runs it. This module looks there first, then
//! at the development bundle (`dist-daemon/main.mjs`), and says so clearly when it finds neither.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashMap;
use std::fs::{create_dir_all, File, OpenOptions};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::{Manager, State, WebviewUrl, WebviewWindowBuilder};

mod app_update;
mod browser;
#[cfg(target_os = "macos")]
mod dmg_cleanup;
mod terminal;
mod update_daemon;

use browser::{browser_close, browser_frame, browser_navigate, browser_open};
use terminal::{terminal_close, terminal_open, terminal_resize, terminal_write};

/// The family's product name, used for the shared-home segment and the pairing `app` claim.
const PRODUCT_NAME: &str = "EnvoyDev";
const DEFAULT_DAEMON_PORT: u16 = 4770;

/// How long to wait for a freshly spawned daemon to publish its claim.
///
/// Generous, because the first start after an install is a cold Node process on a machine that may
/// be busy indexing the same directory. Time spent here is the shell admitting it does not know yet,
/// not a failure of the daemon.
const CLAIM_TIMEOUT: Duration = Duration::from_secs(20);

/// How long a polite POSIX stop gets before it is killed (`kill -TERM` → wait → `-KILL`).
/// Windows uses a longer ask-grace in `stop_child` (daemon drain over the socket).
#[cfg(unix)]
const STOP_GRACE: Duration = Duration::from_secs(5);

/* ────────────────────────────── the shared home ───────────────────────────── */

/// The marker file a home carries, and the two things an older home carried instead.
///
/// These three names are `@envoymesh/node-core`'s `looksLikeHome` verbatim. They are duplicated rather
/// than linked because one side of this rule is Rust and the other is TypeScript, and **the two must
/// agree** — see `resolve_home_with` for what disagreeing cost.
const HOME_MARKER_FILE: &str = "envoymesh.json";
const HOME_PROFILE_DIR: &str = "profile";
const HOME_LEGACY_PROFILE_FILE: &str = "profile.json";
/// The pre-common-root location (`~/.envoymesh`).
const LEGACY_HOME_DIRNAME: &str = ".envoymesh";

/// True when a directory holds something that identifies it as an EnvoyMesh home.
///
/// **The test is what is inside, not whether the directory exists.** A directory that exists and holds
/// no home is not a home: the default root receives a shared `runtime/`, and this app itself creates
/// `<home>/EnvoyDev/logs/`, so "the directory is there" is a question whose answer changes because
/// of something that has nothing to do with which home the user's install lives in.
fn looks_like_home(dir: &Path) -> bool {
    [HOME_MARKER_FILE, HOME_PROFILE_DIR, HOME_LEGACY_PROFILE_FILE]
        .iter()
        .any(|name| dir.join(name).exists())
}

/// The shared home, resolved **exactly as the daemon resolves it**.
///
/// Order: `ENVOYMESH_HOME` (honoured even when it does not exist, so a script may point anywhere) →
/// the per-OS default *when it already holds a home* → legacy `~/.envoymesh` when it holds one →
/// the per-OS default. Adoption matters: an existing user must not silently get a second identity.
fn resolve_shared_home() -> PathBuf {
    let override_home = std::env::var("ENVOYMESH_HOME").ok();
    resolve_home_with(
        override_home.as_deref(),
        &default_home_dir(),
        &home_dir().join(LEGACY_HOME_DIRNAME),
    )
}

/// The rule itself, with its inputs passed in so the adoption cases can be tested without a home.
///
/// **Why the shape of this matters more than it looks.** The daemon resolves the home with
/// `@envoymesh/node-core`'s `resolveHomeDir` — the family's one implementation — and this shell used
/// to resolve it with a rule of its own that treated *existence* as the test. The moment a directory
/// appeared at the per-OS default (on this machine, 2026-09-15, one minute's worth of a shared
/// `runtime/` install), the shell switched homes and the daemon did not:
///
///   * the daemon published its claim in the adopted home (`~/.envoymesh/EnvoyDev/daemon.json`),
///   * the shell looked for that claim in the default home, where it never appears,
///   * `daemon_endpoint` therefore spawned a daemon that saw the live claim, printed "EnvoyDev is
///     already running on this machine" and exited 0 — and the shell reported that exit as a failure
///     ("the daemon exited immediately") while a healthy daemon was serving on the port.
///
/// Restarting could never fix it: the two processes disagreed about a path, not about a process. A
/// rule that is only *nearly* the same as the daemon's is worse than no rule at all.
fn resolve_home_with(override_home: Option<&str>, default: &Path, legacy: &Path) -> PathBuf {
    if let Some(raw) = override_home {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }

    if looks_like_home(default) {
        return default.to_path_buf();
    }
    if looks_like_home(legacy) {
        return legacy.to_path_buf();
    }
    default.to_path_buf()
}

#[cfg(target_os = "macos")]
fn default_home_dir() -> PathBuf {
    home_dir().join("Library").join("Application Support").join("EnvoyMesh")
}

#[cfg(target_os = "windows")]
fn default_home_dir() -> PathBuf {
    // LOCALAPPDATA, never APPDATA: this directory holds private keys, and a roaming profile would
    // ship them to a domain controller.
    match std::env::var("LOCALAPPDATA") {
        Ok(dir) if !dir.trim().is_empty() => PathBuf::from(dir).join("EnvoyMesh"),
        _ => home_dir().join("AppData").join("Local").join("EnvoyMesh"),
    }
}

#[cfg(all(unix, not(target_os = "macos")))]
fn default_home_dir() -> PathBuf {
    match std::env::var("XDG_DATA_HOME") {
        Ok(dir) if !dir.trim().is_empty() => PathBuf::from(dir).join("EnvoyMesh"),
        _ => home_dir().join(".local").join("share").join("EnvoyMesh"),
    }
}

fn home_dir() -> PathBuf {
    // HOME is often unset on Windows, where USERPROFILE is the reliable one.
    for key in ["HOME", "USERPROFILE"] {
        if let Ok(value) = std::env::var(key) {
            if !value.trim().is_empty() {
                return PathBuf::from(value);
            }
        }
    }
    PathBuf::from(".")
}

/// Where this product keeps its own state: `<home>/EnvoyDev`, never inside `profile/`.
fn product_state_dir() -> PathBuf {
    resolve_shared_home().join(PRODUCT_NAME)
}

fn claim_path() -> PathBuf {
    product_state_dir().join("daemon.json")
}

/* ────────────────────────────── the daemon's claim ───────────────────────────── */

/// The daemon's published claim, as `apps/desktop/src/daemon/lock.ts` writes it.
///
/// Only the fields the shell needs are declared, and `serde` ignores the rest: the claim is the
/// daemon's file, it will grow, and a shell that refused to read a claim carrying an extra field
/// would break the app the day the daemon learned something new.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DaemonClaim {
    pub product: String,
    pub instance_id: String,
    pub pid: u32,
    pub host: String,
    pub port: u16,
    pub path: String,
    #[serde(default)]
    pub started_at: String,
    #[serde(default)]
    pub version: String,
    /// Who supervises the daemon: `app` (this shell) or `service` (an OS supervisor).
    ///
    /// Defaulted, so a claim written by a daemon older than this field reads as `app` — the behaviour that
    /// shipped — and `#[serde(default)]` rather than an `Option` because an unknown value must also fall back
    /// to the safe reading rather than fail the parse and strand a healthy daemon with a claim nobody honours.
    #[serde(default)]
    pub managed_by: String,
}

/// What the window is told to dial.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DaemonEndpoint {
    pub host: String,
    pub port: u16,
    pub path: String,
    /// The window compares this against `coder.hello` — the half of the identity check only a
    /// protocol speaker can perform.
    pub instance_id: Option<String>,
    /// `attached` when a daemon was already running, `started` when this window started it.
    pub origin: String,
}

fn read_claim(path: &Path) -> Option<DaemonClaim> {
    let text = std::fs::read_to_string(path).ok()?;
    let claim: DaemonClaim = serde_json::from_str(&text).ok()?;
    // The product name is checked here, unlike the other fields: it is the one whose mismatch would
    // mean adopting somebody else's daemon.
    (claim.product == PRODUCT_NAME).then_some(claim)
}

/// Is this pid still **running**?
///
/// `kill -0` on POSIX, `tasklist` on Windows. Both answer "does a process with this number exist",
/// not "is it our daemon" — pid reuse is real, which is why the claim also carries an `instanceId`
/// and why the window verifies it over the protocol.
///
/// **Existing and running are not the same question, and on POSIX the difference is a zombie.** A process that
/// has exited and has not been reaped still answers `kill -0`; this shell is the parent of the daemon it
/// spawned, so a daemon that dies while a window is open stays a zombie until this process reaps it — through
/// `try_wait` in `daemon_endpoint`, which may be minutes away if nobody asks. A claim naming that pid would be
/// handed to the window as its daemon, and the window would report a daemon that is not answering while the
/// truth is that it is already dead. So the state letter is read, and `Z` is not running. Windows has no such
/// state — an exited process is gone — so `tasklist` is the whole answer there.
#[cfg(unix)]
fn is_alive(pid: u32) -> bool {
    // `kill -0 0` is not a liveness probe: pid 0 means "every process in my process group", and the
    // probe answers *success* — which would make a claim carrying pid 0 look like a running daemon.
    // The same guard exists on the TypeScript side (`lock.ts`, `isProcessAlive`).
    if pid == 0 {
        return false;
    }
    let exists = Command::new("kill")
        .args(["-0", &pid.to_string()])
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .map(|status| status.success())
        .unwrap_or(false);
    if !exists {
        return false;
    }
    !is_zombie(pid)
}

/// Has this process exited without being reaped? `ps` is asked for the state letter, and an unreadable answer
/// counts as *not* a zombie: believing a live process is dead costs a second daemon against one state
/// directory, which is the worse mistake of the two.
#[cfg(unix)]
fn is_zombie(pid: u32) -> bool {
    Command::new("ps")
        .args(["-o", "stat=", "-p", &pid.to_string()])
        .output()
        .map(|output| String::from_utf8_lossy(&output.stdout).trim().starts_with('Z'))
        .unwrap_or(false)
}

#[cfg(windows)]
fn is_alive(pid: u32) -> bool {
    if pid == 0 {
        return false;
    }
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    Command::new("tasklist")
        .args(["/FI", &format!("PID eq {pid}"), "/NH"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map(|output| String::from_utf8_lossy(&output.stdout).contains(&pid.to_string()))
        .unwrap_or(false)
}

/// The claim of a daemon that is still running, if there is one.
fn live_claim() -> Option<DaemonClaim> {
    let claim = read_claim(&claim_path())?;
    is_alive(claim.pid).then_some(claim)
}

/* ────────────────────────────── starting the daemon ───────────────────────────── */

/// The repository this shell was built from, as recorded at compile time.
///
/// `CARGO_MANIFEST_DIR` is `<repo>/apps/desktop/src-tauri`, so the repository root is three levels
/// up. Reading it at *runtime* would be wrong — a packaged app has no repository — which is why this
/// is only ever one candidate alongside the packaged paths, never a requirement.
fn repo_root_from_manifest() -> Option<PathBuf> {
    let manifest = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let root = manifest.parent()?.parent()?.parent()?.to_path_buf();
    root.is_dir().then_some(root)
}

/// Directories a packaged app keeps its resources in.
///
/// macOS puts them in `Contents/Resources`, beside `Contents/MacOS`. Windows and Linux put them in
/// `resources/` next to the executable. Both are searched, and so is the nested `resources/` Tauri
/// adds when the staged folder is already named that.
fn content_roots() -> Vec<PathBuf> {
    let mut roots = Vec::new();
    let Ok(exe) = std::env::current_exe() else {
        return roots;
    };
    let Some(exe_dir) = exe.parent() else {
        return roots;
    };
    roots.push(exe_dir.to_path_buf());
    if let Some(contents) = exe_dir.parent() {
        roots.push(contents.join("Resources"));
    }
    roots.push(exe_dir.join("resources"));
    roots
}

fn first_file(rels: &[&str]) -> Option<PathBuf> {
    for root in content_roots() {
        for rel in rels {
            let path = root.join(rel);
            if path.is_file() {
                return Some(path);
            }
        }
    }
    None
}

/// The Strata CLI staged by `scripts/fetch-strata-cli.mjs`. Not a model pack.
fn resolve_strata_cli() -> Option<PathBuf> {
    if let Ok(raw) = std::env::var("ENVOYDEV_STRATA_CLI") {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            let path = PathBuf::from(trimmed);
            if path.is_file() {
                return Some(path);
            }
        }
    }
    let rels = [
        "strata/bin/strata",
        "strata/bin/strata.cmd",
        "strata/bin/strata.exe",
        "resources/strata/bin/strata",
        "resources/strata/bin/strata.cmd",
        "resources/strata/bin/strata.exe",
        "resources/resources/strata/bin/strata",
        "resources/resources/strata/bin/strata.cmd",
        "resources/resources/strata/bin/strata.exe",
    ];
    if let Some(found) = first_file(&rels) {
        return Some(found);
    }
    if let Some(repo) = repo_root_from_manifest() {
        let root = repo.join("apps").join("desktop").join("src-tauri").join("resources").join("strata");
        for rel in ["bin/strata", "bin/strata.cmd", "bin/strata.exe"] {
            let path = root.join(rel);
            if path.is_file() {
                return Some(path);
            }
        }
    }
    None
}

/// The `bin` directory the installer staged, when this copy of the app shipped one.
fn bundled_bin_dir() -> Option<PathBuf> {
    for root in content_roots() {
        for rel in ["bin", "resources/bin", "resources/resources/bin"] {
            let dir = root.join(rel);
            if dir.join("envoy-harness").is_file() || dir.join("envoy-harness.cmd").is_file() {
                return Some(dir);
            }
        }
    }
    None
}

fn prepend_path(dir: &Path) -> String {
    let current = std::env::var("PATH").unwrap_or_default();
    let sep = if cfg!(windows) { ";" } else { ":" };
    if current.is_empty() {
        dir.display().to_string()
    } else {
        format!("{}{sep}{current}", dir.display())
    }
}

/// Where the daemon's code is.
///
/// In development the bundle is built into the app's own directory (`npm run daemon:build`); when
/// packaged it ships as a resource. The environment override exists for the same reason the port has
/// one: a developer running the daemon under a debugger should not have to fight the supervisor to
/// be the one that serves.
fn resolve_daemon_entry() -> Result<PathBuf, String> {
    if let Ok(raw) = std::env::var("ENVOYDEV_DAEMON_ENTRY") {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            let path = PathBuf::from(trimmed);
            return path
                .is_file()
                .then_some(path)
                .ok_or_else(|| format!("ENVOYDEV_DAEMON_ENTRY points at {trimmed}, which is not a file."));
        }
    }

    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(packaged) = first_file(&[
        "daemon/main.mjs",
        "resources/daemon/main.mjs",
        "resources/resources/daemon/main.mjs",
    ]) {
        candidates.push(packaged);
    }
    if let Some(repo) = repo_root_from_manifest() {
        candidates.push(repo.join("apps").join("desktop").join("dist-daemon").join("main.mjs"));
    }

    candidates
        .iter()
        .find(|path| path.is_file())
        .cloned()
        .ok_or_else(|| {
            "EnvoyDev could not find the daemon to start. Run `npm run daemon:build` first, or set ENVOYDEV_DAEMON_ENTRY.".to_string()
        })
}

/// The Node runtime to run it with.
///
/// Found rather than assumed, because a packaged app has no guaranteed PATH: the app's own resources
/// first, then `ENVOYDEV_NODE`, then whatever `node` resolves to. The installer stages a Node runtime
/// beside the app; a development launch that has neither reports the missing command rather than a
/// window that quietly never connects.
fn resolve_node_exe() -> PathBuf {
    if let Ok(raw) = std::env::var("ENVOYDEV_NODE") {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(exe_dir) = exe.parent() {
            for candidate in [
                exe_dir.join("node-runtime").join("bin").join("node"),
                exe_dir.join("resources").join("node-runtime").join("bin").join("node"),
                exe_dir.join("node-runtime").join("node.exe"),
            ] {
                if candidate.is_file() {
                    return candidate;
                }
            }
        }
    }
    if let Some(bundled) = first_file(&[
        "node-runtime/bin/node",
        "node-runtime/node.exe",
        "resources/node-runtime/bin/node",
        "resources/node-runtime/node.exe",
        "resources/resources/node-runtime/bin/node",
        "resources/resources/node-runtime/node.exe",
    ]) {
        return bundled;
    }
    PathBuf::from("node")
}

/// Open the daemon's log for appending.
///
/// A supervisor that discards its child's output cannot explain a start-up failure, and "it did not
/// work" is the least actionable thing an app can say. The file lives in our own state directory, so
/// it is the user's to read and to delete.
/// A daemon expected to run for weeks must not fill a disk with its own log.
const DAEMON_LOG_CAP_BYTES: u64 = 5 * 1024 * 1024;

/// Is there enough in this log to be worth rotating?
///
/// A named predicate rather than an inline comparison, so the policy is testable without a filesystem — the same
/// division `daemon_pids_to_stop` uses for the pids it signals.
fn should_rotate(len: u64, cap: u64) -> bool {
    len > cap
}

/// The daemon's log, rotated once per cap and then appended to.
///
/// One previous file (`daemon.log.1`) rather than a numbered set: the log is read by a person working out why a
/// daemon restarted, and keeping more than the last one is not worth the disk. The rotation happens **before** the
/// append, so the file this returns is the current one and the cap holds from the first write after it is crossed.
fn open_daemon_log() -> Option<File> {
    let dir = product_state_dir().join("logs");
    create_dir_all(&dir).ok()?;
    let path = dir.join("daemon.log");
    if let Ok(metadata) = std::fs::metadata(&path) {
        if should_rotate(metadata.len(), DAEMON_LOG_CAP_BYTES) {
            // Replacing the previous file is deliberate: `rename` over an existing path is atomic on POSIX, and a
            // rotation that fails must not stop the daemon from logging at all.
            let _ = std::fs::rename(&path, dir.join("daemon.log.1"));
        }
    }
    OpenOptions::new().create(true).append(true).open(path).ok()
}

/// Start the daemon and wait for it to publish its claim.
///
/// The wait is on the **claim file**, not on the port: the claim is written after the socket is
/// listening and records the port the OS actually bound, so a daemon started with port `0` is still
/// reachable without the shell having to find out which port it chose.
fn spawn_daemon(port: u16) -> Result<(DaemonClaim, Child), String> {
    let entry = resolve_daemon_entry()?;
    let node = resolve_node_exe();

    let log = open_daemon_log();
    let log_err = log.as_ref().and_then(|file| file.try_clone().ok());

    let mut command = Command::new(&node);
    command
        .arg(&entry)
        .env("ENVOYDEV_DAEMON_PORT", port.to_string())
        // The home this shell resolved, handed to the child rather than resolved a second time.
        //
        // The claim this function is about to wait for is the claim the child writes, so the two must
        // not be able to disagree about which home that is. Passing it makes the shell's answer the
        // one that counts: the shell is what the user launched, it is what looks for the claim, and a
        // child that resolved the same rule independently could still be run under a different
        // environment (`HOME`, `LOCALAPPDATA`, even `ENVOYMESH_HOME` set for one of the two).
        .env("ENVOYMESH_HOME", resolve_shared_home())
        .stdin(Stdio::null())
        .stdout(log.map(Stdio::from).unwrap_or_else(Stdio::null))
        .stderr(log_err.map(Stdio::from).unwrap_or_else(Stdio::null));

    // The installer ships Envoy Harness beside the app. Putting that directory first is what makes
    // the packaged copy the one that runs, ahead of an older install the user's shell might still
    // have. A development launch has no staged bin, so this stays unset.
    if let Some(bin) = bundled_bin_dir() {
        command.env("ENVOYDEV_BUNDLED_BIN", &bin);
        command.env("PATH", prepend_path(&bin));
    }

    // The Strata CLI ships with the app. Model files do not. The daemon uses this
    // path and does not ask the user to install the tool.
    if let Some(cli) = resolve_strata_cli() {
        command.env("ENVOYDEV_STRATA_CLI", &cli);
    }

    // Its own process group, so that stopping it stops what it started. Without this an agent the
    // daemon spawned survives the daemon and keeps writing to the user's working tree — the failure
    // the family's platform layer exists to prevent.
    #[cfg(unix)]
    {
        use std::os::unix::process::CommandExt;
        command.process_group(0);
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // CREATE_NEW_PROCESS_GROUP: same ownership rule as Unix `process_group(0)`.
        // CREATE_NO_WINDOW: `node.exe` is a console subsystem binary. Spawning it from a GUI app
        // without this flag opens a blank console beside the window — macOS has no equivalent.
        // Same flag as the in-app terminal (`terminal.rs`).
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW);
    }

    let mut child = command
        .spawn()
        .map_err(|error| format!("EnvoyDev could not start its daemon with {}: {error}", node.display()))?;
    let pid = child.id();

    let deadline = Instant::now() + CLAIM_TIMEOUT;
    while Instant::now() < deadline {
        if let Some(claim) = read_claim(&claim_path()) {
            // Our own child's claim, or a daemon that is genuinely running: either way there is a
            // daemon to talk to. A *live* claim from another pid means another window won the race,
            // which is normal when two open at once — attach, and let our child exit on its own when
            // it notices the claim belongs to somebody else.
            if claim.pid == pid || is_alive(claim.pid) {
                return Ok((claim, child));
            }
        }
        if let Ok(Some(status)) = child.try_wait() {
            return Err(format!(
                "EnvoyDev's daemon exited immediately ({status}). Its output is in {}.",
                product_state_dir().join("logs").join("daemon.log").display()
            ));
        }
        std::thread::sleep(Duration::from_millis(100));
    }

    stop_child(pid);
    Err(format!(
        "EnvoyDev's daemon did not finish starting within {} seconds. Its output is in {}.",
        CLAIM_TIMEOUT.as_secs(),
        product_state_dir().join("logs").join("daemon.log").display()
    ))
}

/* ────────────────────────────── stopping it ────────────────────────────── */

/// Stop a daemon and everything it started.
///
/// Never by port, never by name, and never "whatever is listening": only a pid this shell spawned
/// or the pid in our own claim file. On POSIX the signal goes to that process group, because the
/// shell starts the daemon in its own group (`process_group(0)`) so the agents it spawned die with
/// it. The family's shell learned the other way the expensive way — it used to kill whatever held
/// its ports, by pid from `lsof`, which is correct on a developer's machine and dangerous the
/// moment it is not.
fn stop_child(pid: u32) {
    #[cfg(unix)]
    {
        // The negative pid addresses the process group, so agents the daemon spawned die with it.
        let _ = Command::new("kill").args(["-TERM", &format!("-{pid}")]).status();
        let deadline = Instant::now() + STOP_GRACE;
        while Instant::now() < deadline {
            if !is_alive(pid) {
                return;
            }
            std::thread::sleep(Duration::from_millis(100));
        }
        let _ = Command::new("kill").args(["-KILL", &format!("-{pid}")]).status();
    }
    #[cfg(windows)]
    {
        // **Ask first, kill last.** `taskkill /F` is a *kill*: an agent's process is left behind and the daemon's
        // drain is skipped, so a window closing would cut work in half. Windows has no signal an unrelated process
        // can send — which is exactly why the daemon answers `coder.shutdown` over its own socket, and why it can
        // be asked politely from here. Same home as the daemon was started with, or the two could disagree about
        // which daemon is being addressed.
        //
        // The grace is longer than `STOP_GRACE` on purpose: that is how long a *signal* gets, while this waits for
        // the daemon's own drain, which is allowed ten seconds (`runs.stopAll`). Killing at five would cut short a
        // shutdown that was going perfectly well.
        let ask_grace = Duration::from_secs(15);
        if let Ok(entry) = resolve_daemon_entry() {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            let asked = Command::new(resolve_node_exe())
                .arg(&entry)
                .arg("stop")
                .env("ENVOYMESH_HOME", resolve_shared_home())
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .creation_flags(CREATE_NO_WINDOW)
                .spawn();
            if let Ok(mut ask) = asked {
                let deadline = Instant::now() + ask_grace;
                while Instant::now() < deadline {
                    if !is_alive(pid) {
                        // Gone, on its own terms. The daemon is what matters here, not the asker's exit status.
                        let _ = ask.wait();
                        return;
                    }
                    if matches!(ask.try_wait(), Ok(Some(_))) {
                        // The asker finished and the daemon did not: asking is not going to work, so stop waiting.
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(100));
                }
                let _ = ask.kill();
                let _ = ask.wait();
            }
        }
        // The last resort, and only that: whatever is still alive here was not stopped by asking.
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            let _ = Command::new("taskkill")
                .args(["/PID", &pid.to_string(), "/T", "/F"])
                .creation_flags(CREATE_NO_WINDOW)
                .status();
        }
    }
}

/* ────────────────────────────── the shell's state ────────────────────────────── */

/// What the shell knows about the daemon it is responsible for.
#[derive(Default)]
struct Supervisor {
    child: Mutex<Option<Child>>,
}

/// The port the daemon should listen on, overridable for development and for a second window's
/// daemon-less attach.
fn daemon_port() -> u16 {
    std::env::var("ENVOYDEV_DAEMON_PORT")
        .ok()
        .and_then(|raw| raw.trim().parse::<u16>().ok())
        .unwrap_or(DEFAULT_DAEMON_PORT)
}

/// Wait for a daemon that is already starting to publish its claim.
fn wait_for_claim() -> Result<DaemonClaim, String> {
    let deadline = Instant::now() + CLAIM_TIMEOUT;
    while Instant::now() < deadline {
        if let Some(claim) = live_claim() {
            return Ok(claim);
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    Err("EnvoyDev's daemon is still starting. Open the window again in a moment.".to_string())
}

fn endpoint_from(claim: DaemonClaim, origin: &str) -> DaemonEndpoint {
    DaemonEndpoint {
        host: claim.host,
        port: claim.port,
        path: claim.path,
        instance_id: Some(claim.instance_id),
        origin: origin.to_string(),
    }
}

/* ────────────────────────────── commands the window may call ────────────────────────────── */

#[tauri::command]
fn coder_paths() -> serde_json::Value {
    let state = product_state_dir();
    serde_json::json!({
        "sharedHome": resolve_shared_home().to_string_lossy(),
        "stateDir": state.to_string_lossy(),
        "daemonPort": daemon_port(),
        "product": PRODUCT_NAME,
    })
}

/// Where the window should connect — the shell's decision, not the window's.
///
/// The window asks for *the daemon*; this function decides what that means. It attaches when a
/// daemon is already running and starts one when it is not, so a second window never competes for
/// the same state directory. The `instanceId` it returns is the point of the whole arrangement: the
/// window compares it against `coder.hello`, because only the window can ask.
#[tauri::command(async)]
fn daemon_endpoint(supervisor: State<'_, Supervisor>) -> Result<DaemonEndpoint, String> {
    let _starting = update_daemon::enter()?;
    if let Some(claim) = live_claim() {
        return Ok(endpoint_from(claim, "attached"));
    }

    {
        let mut slot = supervisor
            .child
            .lock()
            .map_err(|_| "EnvoyDev's daemon supervisor is unusable.".to_string())?;
        // Reap a child that has exited, so the slot reflects reality rather than history.
        if let Some(existing) = slot.as_mut() {
            if let Ok(Some(_)) = existing.try_wait() {
                *slot = None;
            }
        }
        // We already started one and it is still going: wait for its claim rather than spawning a
        // second child for every window that asks.
        if slot.is_some() {
            drop(slot);
            return wait_for_claim().map(|claim| endpoint_from(claim, "started"));
        }
    }

    let (claim, child) = spawn_daemon(daemon_port())?;
    // Recorded only when the claim is this child. Another launch that won the race is the daemon
    // quit will stop, via the claim; this child notices and exits on its own.
    if claim.pid == child.id() {
        if let Ok(mut slot) = supervisor.child.lock() {
            *slot = Some(child);
        }
    }
    Ok(endpoint_from(claim, "started"))
}

/// What the supervisor is doing, for the window's diagnostics and for a future tray.
#[tauri::command]
fn daemon_status(supervisor: State<'_, Supervisor>) -> serde_json::Value {
    let managed_pid = supervisor
        .child
        .lock()
        .ok()
        .and_then(|slot| slot.as_ref().map(|child| child.id()));
    let claim = live_claim();
    serde_json::json!({
        "claimPath": claim_path().to_string_lossy(),
        "managedPid": managed_pid,
        "running": claim.is_some(),
        "pid": claim.as_ref().map(|claim| claim.pid),
        "port": claim.as_ref().map(|claim| claim.port),
    })
}

/* ────────────────────────────── the shell itself ────────────────────────────── */

fn main() {
    // Creating the state directory here (rather than on first write) means a permissions problem
    // surfaces at startup, in front of the user, instead of mid-task.
    let _ = create_dir_all(product_state_dir());

    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(Supervisor::default())
        .manage(PendingProjects::default())
        .manage(terminal::Sessions::default())
        .manage(browser::Pages::default())
        .manage(HomeSshTunnels::default())
        // `daemon_port` is deliberately *not* a command any more. The window asks where the daemon
        // is (`daemon_endpoint`) rather than which port to dial: the shell decides what "the daemon"
        // means, and a command that handed out a port would invite the window to build a URL of its
        // own. `coder_paths` still reports it, for diagnostics.
        .setup(|app| {
            update_daemon::refresh_service_after_update(app.package_info().version.to_string());
            // macOS DMG: eject the installer volume (closes its Finder window) and offer to trash
            // the downloaded `.dmg`. Cannot run during the drag — only once the installed app opens.
            #[cfg(target_os = "macos")]
            dmg_cleanup::after_launch();
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
                coder_paths,
                daemon_endpoint,
                daemon_status,
                paired_homes_read,
                paired_homes_write,
                paired_home_ssh_forward,
                pick_folder,
                // The clipboard: `Copy` beside an install command must not depend on the webview's gesture rules,
                // which is what `copy_text`'s own doc explains.
                copy_text,
                // Multi-window: open another window on the same daemon, optionally focused on a project.
                new_window,
                take_pending_project,
                terminal_open,
                terminal_write,
                terminal_resize,
                terminal_close,
                browser_open,
                browser_frame,
                browser_navigate,
                browser_close,
                app_update::app_product_version,
                app_update::check_app_update,
                app_update::install_app_update,
                app_update::open_external_url
            ])
        .build(tauri::generate_context!())
        .expect("EnvoyDev failed to start")
        .run(|app, event| {
            match event {
                // Quit, including the exit requested when the last window closes. One path, so the
                // grace wait below cannot run twice.
                tauri::RunEvent::ExitRequested { .. } => stop_daemon_for_exit(app),
                // macOS leaves the process running after the last window closes. A shipped app does
                // not: closing the window is how a person stops it, and the daemon has to go with it.
                // Another window of this same process keeps the daemon — `webview_windows` is not empty.
                tauri::RunEvent::WindowEvent {
                    event: tauri::WindowEvent::Destroyed,
                    ..
                } => {
                    if app.webview_windows().is_empty() {
                        app.exit(0);
                    }
                }
                _ => {}
            }
        });
}

/// Set once `stop_daemon_for_exit` has begun, so a second `ExitRequested` (last-window close, then
/// the exit it requests) does not wait out the grace period twice.
static DAEMON_STOP_STARTED: AtomicBool = AtomicBool::new(false);

/// Pids to signal when the app is quitting.
///
/// The child this process spawned, and the daemon the claim names when this window only attached.
/// The same pid is listed once. Pid 0 is never a process.
fn daemon_pids_to_stop(managed: Option<u32>, claim: Option<&DaemonClaim>) -> Vec<u32> {
    let mut pids = Vec::new();
    if let Some(pid) = managed {
        if pid != 0 {
            pids.push(pid);
        }
    }
    // **The claim's pid is stopped only when the claim is ours to stop.**
    //
    // A daemon an OS supervisor owns must survive this window quitting: that is the whole point of running it as
    // a service, and the phone may be talking to it at the time. Our own *child* above is still stopped even
    // then, because that process is one we spawned and it is not serving anybody.
    if let Some(claim) = claim {
        if claim.managed_by != "service" && claim.pid != 0 && !pids.contains(&claim.pid) {
            pids.push(claim.pid);
        }
    }
    pids
}

/// Stop the daemon this app is responsible for.
///
/// A window that attached still names that daemon in the claim. Leaving it running is how a later
/// launch talks to an older build after the person quit. A second copy of the app shares the one
/// daemon; quitting either copy stops it, which is the same rule as quitting the only copy.
fn stop_daemon_for_exit(app: &tauri::AppHandle) {
    // Terminals are our children in their own session, so they do not die with the process
    // group. Same exit path as the daemon, including the second call that returns below.
    terminal::shutdown(app);
    if DAEMON_STOP_STARTED.swap(true, Ordering::SeqCst) {
        return;
    }
    let supervisor = app.state::<Supervisor>();
    // The guard is taken and dropped inside its own scope: `State` borrows the app, and a guard
    // that outlives the statement borrows it past the end of the function.
    let managed = {
        match supervisor.child.lock() {
            Ok(mut slot) => slot.take().map(|child| child.id()),
            Err(_) => None,
        }
    };
    let claim = live_claim();
    for pid in daemon_pids_to_stop(managed, claim.as_ref()) {
        stop_child(pid);
    }
}

/* ────────────────────────────── multi-window ────────────────────────────── */

/// Sequence for additional window labels (`win-1`, `win-2`, …). The first window is `main`
/// (from `tauri.conf.json`); every later window needs a distinct label so capabilities can
/// cover them with a glob without colliding with the primary.
static WINDOW_SEQ: AtomicU64 = AtomicU64::new(1);

/// Project id to land on, keyed by the window label that should consume it.
///
/// Same shape as Paseo's pending-open-project store: the shell records the path/id when it
/// creates the window, and the window pulls it once on mount. A global would race; a URL query
/// is fragile across Tauri's app/dev URLs — so the label is the key.
#[derive(Default)]
struct PendingProjects(Mutex<HashMap<String, String>>);

/**
 * Open another EnvoyDev window on the same daemon, optionally landing on a project.
 *
 * ## Why the shell owns this
 *
 * The daemon already accepts many connections (one per window). What was missing is *creating*
 * a second window: the capability list was scoped to `main`, and there was no command. This is
 * that command — Paseo's `paseo:window:openNew` translated to Tauri.
 *
 * Additional windows open at the default size and let the OS cascade them; they do not restore
 * the primary window's saved geometry (we do not yet persist window state at all).
 */
#[tauri::command]
fn new_window(
    app: tauri::AppHandle,
    pending: State<'_, PendingProjects>,
    project_id: Option<String>,
) -> Result<(), String> {
    let seq = WINDOW_SEQ.fetch_add(1, Ordering::Relaxed);
    let label = format!("win-{seq}");
    let project = project_id
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string);

    let builder = WebviewWindowBuilder::new(&app, &label, WebviewUrl::App("index.html".into()))
        .title("EnvoyDev")
        .inner_size(1280.0, 820.0)
        .min_inner_size(900.0, 560.0)
        .resizable(true);

    // hidden_title + Overlay title bar are macOS-only APIs on WebviewWindowBuilder.
    #[cfg(target_os = "macos")]
    let builder = builder.hidden_title(true).title_bar_style(tauri::TitleBarStyle::Overlay);

    // Record the landing project *before* the webview can ask for it — otherwise a fast mount
    // can race an empty map (Paseo's store is filled in `onCreated` for the same reason).
    if let Some(id) = project {
        let mut map = pending
            .0
            .lock()
            .map_err(|_| "EnvoyDev's pending-project map is unusable.".to_string())?;
        map.insert(label.clone(), id);
    }

    if let Err(error) = builder.build() {
        if let Ok(mut map) = pending.0.lock() {
            map.remove(&label);
        }
        return Err(format!("Could not open a new window: {error}"));
    }
    Ok(())
}

/**
 * The project this window was opened for, if any — taken once, then gone.
 *
 * The window asks on mount (like Paseo's `getPendingOpenProject`). Taking rather than peeking
 * means a reload does not re-focus a project the user already left.
 */
#[tauri::command]
fn take_pending_project(
    window: tauri::WebviewWindow,
    pending: State<'_, PendingProjects>,
) -> Option<String> {
    pending.0.lock().ok()?.remove(window.label())
}

/**
 * Ask the operating system for a folder.
 *
 * ## Why this is in the shell and not in the window
 *
 * A webview cannot open a native picker; only the process that owns a window can. That is the same
 * boundary as `daemon_endpoint`: the window asks *for a folder*, the shell decides how to ask the user.
 *
 * ## The method
 *
 * One path on every desktop OS: `rfd` with this window as parent. Parenting is what makes the dialog
 * key immediately — an unparented chooser (AppleScript `osascript`, a freestanding WinForms dialog,
 * zenity without a transient-for hint) can appear on screen while the first click only activates it.
 * `rfd` uses NSOpenPanel / IFileDialog / the XDG portal (or GTK) under the hood, so we do not shell
 * out and do not depend on zenity/kdialog being installed.
 *
 * ## Cancel vs failure
 *
 * Cancelling is `Ok(None)`. `rfd` does not distinguish "no dialog backend" as a separate error on
 * the platforms we ship; a missing portal on Linux simply returns `None`, and the window already
 * offers typing a path when the shell itself is absent (`hasShellPicker()`).
 */
#[tauri::command]
fn pick_folder(
    window: tauri::WebviewWindow,
    prompt: Option<String>,
    default_path: Option<String>,
) -> Result<Option<String>, String> {
    let title = prompt
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or("Choose a folder")
        .to_string();
    let default_path = default_path
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string);

    #[cfg(any(target_os = "macos", target_os = "windows", target_os = "linux"))]
    {
        let _ = window.set_focus();
        let mut dialog = rfd::FileDialog::new().set_title(&title);
        if let Some(path) = default_path.as_deref() {
            let start = {
                let path = std::path::PathBuf::from(path);
                if path.is_dir() {
                    path
                } else {
                    path.parent()
                        .filter(|parent| parent.is_dir())
                        .map(|parent| parent.to_path_buf())
                        .unwrap_or(path)
                }
            };
            dialog = dialog.set_directory(start);
        }
        // Parenting is what makes the panel key immediately — without it, the first click only
        // activates the dialog (macOS sheet / Windows IFileDialog / Linux portal transient-for).
        dialog = dialog.set_parent(&window);
        let path = dialog.pick_folder();
        return Ok(path.map(|p| {
            p.to_string_lossy()
                .trim_end_matches(['/', '\\'])
                .to_string()
        }));
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
    {
        let _ = (window, title, default_path);
        Ok(None)
    }
}

/**
 * **Put text on the clipboard, through the platform's own tool.**
 *
 * ## Why the window asks the shell instead of calling the webview's clipboard API
 *
 * `navigator.clipboard.writeText` works in all three webviews this product ships in — the packaged origins are
 * secure contexts (`tauri://localhost` on macOS and Linux, `http://tauri.localhost` on Windows), so the API is
 * there — but it is gated on a **live user gesture**: WebKit rejects the write with `NotAllowedError` if anything
 * was awaited first. The window still tries it first, in the same tick as the click, and this command is what
 * catches the rest: a refused permission, and every WebKitGTK build where the API is missing (before 2.40) or its
 * `javascriptCanAccessClipboard` is off — which is the default there, and which also disables the legacy
 * `document.execCommand("copy")` path. On such a machine the Copy control beside an install command had no working
 * path at all, and a user was left to retype a command line from a screenshot.
 *
 * ## Why a command rather than a plugin
 *
 * The supported route is `tauri-plugin-clipboard-manager`, and this was written that way first. It cannot be built
 * on the machine this was developed on: `cargo` cannot reach the registry through this environment's network, so
 * the new dependency made the whole shell unbuildable — including the owner's own `tauri dev`, which then sat
 * waiting on the package-cache lock. A dependency that cannot be fetched is worse than the tool we already have,
 * so the clipboard goes through the platform's own binary instead, which is what the folder picker used
 * to do before `rfd`: no new crate when the registry is unreachable, and an honest error naming what
 * was tried.
 *
 * ## The three platforms
 *
 *   * **macOS** — `pbcopy`, which ships with the system.
 *   * **Windows** — `Set-Clipboard` through PowerShell, reading stdin so that no text ever reaches a command line
 *     (quoting a command with `'` and `"` in it into a shell is how a copy becomes an injection). `clip.exe` is
 *     the fallback for a machine where PowerShell is unavailable, and it is second because it writes in the OEM
 *     code page: a command with a non-ASCII character in it survives the first and not the second.
 *   * **Linux** — `wl-copy` on Wayland, then `xclip`, then `xsel`. All three read stdin.
 *
 * Returns the tool it used, so the window (or a test) can say which path answered rather than only that something
 * did.
 */
/// Path for thin-client home credentials (`docs/envoydev-paired-homes.md`).
fn paired_homes_path() -> PathBuf {
    product_state_dir().join("paired-homes.json")
}

/// Read paired-home credentials. Missing file → empty Ok so the window can mint a client id.
#[tauri::command]
fn paired_homes_read() -> Result<Option<String>, String> {
    let path = paired_homes_path();
    match std::fs::read_to_string(&path) {
        Ok(text) => Ok(Some(text)),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(err) => Err(format!("could not read {}: {err}", path.display())),
    }
}

/// Write paired-home credentials (tokens included). Shell-owned file under product state — mode 0o600
/// on Unix so a multi-user machine does not leave the token world-readable.
#[tauri::command]
fn paired_homes_write(text: String) -> Result<(), String> {
    let dir = product_state_dir();
    std::fs::create_dir_all(&dir).map_err(|err| format!("could not create {}: {err}", dir.display()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(0o700));
    }
    let path = paired_homes_path();
    #[cfg(unix)]
    {
        use std::io::Write;
        use std::os::unix::fs::OpenOptionsExt;
        let mut file = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .mode(0o600)
            .open(&path)
            .map_err(|err| format!("could not write {}: {err}", path.display()))?;
        file
            .write_all(text.as_bytes())
            .map_err(|err| format!("could not write {}: {err}", path.display()))?;
        return Ok(());
    }
    #[cfg(not(unix))]
    {
        std::fs::write(&path, text).map_err(|err| format!("could not write {}: {err}", path.display()))
    }
}

/// Live SSH local-forwards for paired homes (hop → this laptop's loopback).
#[derive(Default)]
struct HomeSshTunnels {
    children: std::sync::Mutex<std::collections::HashMap<String, Child>>,
}

/// Open `ssh -N -L local:127.0.0.1:remotePort` for a paired-home hop. Returns `ws://127.0.0.1:…/path`.
#[tauri::command]
fn paired_home_ssh_forward(
    tunnels: tauri::State<'_, HomeSshTunnels>,
    hop: String,
    remote_port: u16,
    path: String,
) -> Result<String, String> {
    let key = format!("{hop}|{remote_port}|{path}");
    let parsed = parse_ssh_hop(&hop).ok_or_else(|| format!("could not read SSH hop: {hop}"))?;
    if remote_port == 0 {
        return Err("remote daemon port must be positive".into());
    }

    {
        let mut map = tunnels
            .children
            .lock()
            .map_err(|_| "ssh tunnel state is poisoned".to_string())?;
        if let Some(child) = map.get_mut(&key) {
            match child.try_wait() {
                Ok(None) => {
                    // Still running — but we did not persist the local port on the first open.
                    // Drop and reopen so the returned URL is always accurate.
                    let _ = child.kill();
                    map.remove(&key);
                }
                Ok(Some(_)) | Err(_) => {
                    let _ = child.kill();
                    map.remove(&key);
                }
            }
        }
    }

    let local_port = free_loopback_port().map_err(|err| format!("could not reserve a local port: {err}"))?;
    let ws_path = if path.starts_with('/') {
        path.clone()
    } else {
        format!("/{path}")
    };
    let target = match &parsed.user {
        Some(user) => format!("{user}@{}", parsed.host),
        None => parsed.host.clone(),
    };
    let mut cmd = Command::new("ssh");
    cmd.args([
        "-N",
        "-o",
        "ExitOnForwardFailure=yes",
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=accept-new",
        "-o",
        "ServerAliveInterval=15",
        "-L",
        &format!("{local_port}:127.0.0.1:{remote_port}"),
        "-p",
        &parsed.port.to_string(),
        &target,
    ]);
    cmd.stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    let mut child = cmd
        .spawn()
        .map_err(|err| format!("could not start ssh: {err}"))?;
    // Brief settle — ExitOnForwardFailure kills a bad forward; try_wait catches immediate death.
    std::thread::sleep(std::time::Duration::from_millis(350));
    match child.try_wait() {
        Ok(None) => {}
        Ok(Some(status)) => {
            return Err(format!("ssh exited before the tunnel was ready ({status})"));
        }
        Err(err) => return Err(format!("could not check ssh: {err}")),
    }
    let mut map = tunnels
        .children
        .lock()
        .map_err(|_| "ssh tunnel state is poisoned".to_string())?;
    map.insert(key, child);
    Ok(format!("ws://127.0.0.1:{local_port}{ws_path}"))
}

struct ParsedHop {
    user: Option<String>,
    host: String,
    port: u16,
}

fn parse_ssh_hop(raw: &str) -> Option<ParsedHop> {
    let text = raw.trim();
    if text.is_empty() {
        return None;
    }
    let (user, rest) = match text.split_once('@') {
        Some((u, r)) if !u.is_empty() => (Some(u.to_string()), r),
        _ => (None, text),
    };
    if let Some((host, port_s)) = rest.rsplit_once(':') {
        let port: u16 = port_s.parse().ok()?;
        if host.is_empty() || port == 0 {
            return None;
        }
        return Some(ParsedHop {
            user,
            host: host.to_string(),
            port,
        });
    }
    Some(ParsedHop {
        user,
        host: rest.to_string(),
        port: 22,
    })
}

fn free_loopback_port() -> std::io::Result<u16> {
    let listener = std::net::TcpListener::bind(("127.0.0.1", 0))?;
    Ok(listener.local_addr()?.port())
}

#[tauri::command]
fn copy_text(text: String) -> Result<String, String> {
    #[cfg(target_os = "macos")]
    {
        write_stdin("pbcopy", &[], &text)?;
        return Ok("pbcopy".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        let script = "Set-Clipboard -Value ([Console]::In.ReadToEnd())";
        if write_stdin(
            "powershell",
            &["-NoProfile", "-NonInteractive", "-Command", script],
            &text,
        )
        .is_ok()
        {
            return Ok("powershell".to_string());
        }
        write_stdin("clip", &[], &text)?;
        return Ok("clip".to_string());
    }

    #[cfg(target_os = "linux")]
    {
        // Prefer the Wayland tool, then the two X11 ones. Each is tried in order, and what was tried is named
        // when none of them is installed — the same rule `pick_folder` follows for its dialogs.
        let mut tried: Vec<&str> = Vec::new();
        for (bin, args) in [
            ("wl-copy", vec![]),
            ("xclip", vec!["-selection", "clipboard"]),
            ("xsel", vec!["--clipboard", "--input"]),
        ] {
            match write_stdin(bin, &args, &text) {
                Ok(()) => return Ok(bin.to_string()),
                Err(_) => tried.push(bin),
            }
        }
        return Err(format!(
            "no clipboard tool available (tried {}). Install wl-clipboard, xclip or xsel to copy commands here.",
            tried.join(", ")
        ));
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
    {
        let _ = text;
        Err("this platform has no clipboard path in this build".to_string())
    }
}

/// Feed `text` to a platform tool on stdin and fail loudly if the tool does.
///
/// Reading from stdin rather than taking the text as an argument is the whole safety margin: a command line is
/// parsed by a shell on one platform and by `CreateProcess` on another, and an install line is text a user is
/// meant to copy — quotes, backslashes, `&` and newlines included.
#[cfg(any(target_os = "macos", target_os = "windows", target_os = "linux"))]
fn write_stdin(bin: &str, args: &[&str], text: &str) -> Result<(), String> {
    use std::io::Write as _;

    let mut child = Command::new(bin)
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("{bin} is not available: {error}"))?;

    let mut stdin = child
        .stdin
        .take()
        .ok_or_else(|| format!("{bin} did not accept input"))?;
    stdin
        .write_all(text.as_bytes())
        .map_err(|error| format!("{bin} refused the text: {error}"))?;
    drop(stdin);

    let output = child
        .wait_with_output()
        .map_err(|error| format!("{bin} could not be waited for: {error}"))?;
    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(format!("{bin} exited {}: {detail}", output.status));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn with_home<T>(value: &str, body: impl FnOnce() -> T) -> T {
        std::env::set_var("ENVOYMESH_HOME", value);
        let result = body();
        std::env::remove_var("ENVOYMESH_HOME");
        result
    }

    /**
     * **The clipboard path, end to end, on this machine.**
     *
     * Not a mock: the command runs the platform's own tool and the test reads the clipboard back with the
     * platform's own reader. That is the only instrument that can tell "the Copy control works" from "the promise
     * resolved" — and the gesture rule this command exists for is a *runtime* behaviour no type can express.
     *
     * The text is deliberately hostile: quotes, an ampersand, `$HOME`, a newline. An implementation that passed
     * the text as a shell argument instead of writing it to stdin would mangle or execute exactly this string, and
     * an install line is text a user is meant to copy verbatim.
     *
     * The developer's own clipboard is saved and put back, because a test that eats what someone was about to
     * paste is a test people stop running.
     *
     * `pbpaste` here is the *test's* instrument — `copy_text` itself only ever writes, which is the whole of what
     * this product asks the clipboard for.
     */
    #[test]
    #[cfg(target_os = "macos")]
    fn a_hostile_command_lands_on_the_clipboard_verbatim() {
        let before = Command::new("pbpaste").output().ok().map(|out| out.stdout);

        let command = "npm install -g \"pkg\" && echo $HOME > /dev/null; echo 'done'";
        let tool = copy_text(command.to_string()).expect("the clipboard write should land");
        assert_eq!(tool, "pbcopy");

        let read_back = Command::new("pbpaste").output().expect("pbpaste is part of macOS");
        assert_eq!(
            String::from_utf8_lossy(&read_back.stdout),
            command,
            "the clipboard must carry the command verbatim"
        );

        if let Some(previous) = before {
            let _ = write_stdin("pbcopy", &[], &String::from_utf8_lossy(&previous));
        }
    }

    /** A missing tool is an honest error naming it, never a silent success. */
    #[test]
    fn a_clipboard_tool_that_is_not_there_is_reported_by_name() {
        let error = write_stdin("envoydev-no-such-clipboard-tool", &[], "x").expect_err("there is no such tool");
        assert!(error.contains("envoydev-no-such-clipboard-tool"), "{error}");
    }

    #[test]
    fn env_override_wins_and_is_not_required_to_exist() {
        with_home("/tmp/envoydev-test-home", || {
            assert_eq!(resolve_shared_home(), PathBuf::from("/tmp/envoydev-test-home"));
            assert_eq!(
                product_state_dir(),
                PathBuf::from("/tmp/envoydev-test-home").join("EnvoyDev")
            );
            // The claim lives beside the state it describes, never in a shared temp directory: two
            // homes are two daemons, and one claim file would make them fight over it.
            assert_eq!(claim_path(), product_state_dir().join("daemon.json"));
        });
    }

    #[test]
    fn product_state_never_lives_inside_the_profile() {
        // The family's §5 rule: kernel state in `profile/`, product state in `<home>/<product>/`.
        let state = product_state_dir();
        assert!(state.ends_with(PRODUCT_NAME));
        assert!(!state.to_string_lossy().contains("profile"));
    }

    #[test]
    fn the_default_home_is_per_os_and_never_roams() {
        let dir = default_home_dir().to_string_lossy().to_string();
        assert!(dir.contains("EnvoyMesh"));
        #[cfg(target_os = "windows")]
        assert!(!dir.contains("Roaming"));
    }

    /// A directory of its own per test — the home rule is about what is *inside* a directory, and two
    /// tests sharing one would see each other's markers.
    fn temp_home(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("envoydev-home-{}-{}", std::process::id(), name));
        let _ = std::fs::remove_dir_all(&dir);
        create_dir_all(&dir).expect("create temp home");
        dir
    }

    #[test]
    fn a_directory_at_the_default_root_without_a_home_inside_is_not_a_home() {
        // The failure this rule was rewritten for, on the machine it was rewritten on: the per-OS
        // default existed and held a shared `runtime/` and this app's own `logs/`, while the actual
        // install — profile and all — lived in the legacy home. Existence is not a home.
        let default = temp_home("default-empty");
        create_dir_all(default.join("runtime")).expect("create runtime");
        create_dir_all(default.join("EnvoyDev").join("logs")).expect("create product logs");
        let legacy = temp_home("legacy-real");
        create_dir_all(legacy.join("profile")).expect("create profile");

        assert_eq!(resolve_home_with(None, &default, &legacy), legacy);
    }

    #[test]
    fn a_home_at_the_default_root_wins_over_an_install_in_the_legacy_home() {
        // The family's precedence, unchanged: a real home at the conventional root is the home.
        let default = temp_home("default-real");
        std::fs::File::create(default.join(HOME_MARKER_FILE)).expect("marker");
        let legacy = temp_home("legacy-also-real");
        create_dir_all(legacy.join("profile")).expect("profile");

        assert_eq!(resolve_home_with(None, &default, &legacy), default);
    }

    #[test]
    fn the_legacy_home_is_adopted_when_it_is_the_only_install() {
        let default = temp_home("default-absent").join("does-not-exist");
        let legacy = temp_home("legacy-only");
        std::fs::File::create(legacy.join(HOME_LEGACY_PROFILE_FILE)).expect("profile.json");

        assert_eq!(resolve_home_with(None, &default, &legacy), legacy);
    }

    #[test]
    fn with_no_install_anywhere_the_default_root_is_chosen_and_creating_state_does_not_change_it() {
        // A first run must be able to create its own state without changing the answer: this shell
        // creates `<home>/EnvoyDev` at startup, and if that made the default root "look like a
        // home", the next launch could resolve somewhere else than the first one did.
        let default = temp_home("first-run").join("EnvoyMesh");
        let legacy = temp_home("first-run-legacy").join(LEGACY_HOME_DIRNAME);
        assert_eq!(resolve_home_with(None, &default, &legacy), default);

        create_dir_all(default.join(PRODUCT_NAME)).expect("create product state");
        assert_eq!(resolve_home_with(None, &default, &legacy), default);
    }

    #[test]
    fn the_env_override_is_never_second_guessed() {
        // Honoured even when it does not exist, and even when both other candidates are real homes.
        let default = temp_home("override-default");
        create_dir_all(default.join("profile")).expect("profile");
        let legacy = temp_home("override-legacy");
        create_dir_all(legacy.join("profile")).expect("profile");

        assert_eq!(
            resolve_home_with(Some("/tmp/envoydev-pointed-elsewhere"), &default, &legacy),
            PathBuf::from("/tmp/envoydev-pointed-elsewhere")
        );
        // An empty or blank value is not an override — the family's rule trims before it decides.
        assert_eq!(resolve_home_with(Some("   "), &default, &legacy), default);
    }

    #[test]
    fn daemon_port_can_be_overridden_for_development() {
        std::env::set_var("ENVOYDEV_DAEMON_PORT", "4771");
        assert_eq!(daemon_port(), 4771);
        std::env::set_var("ENVOYDEV_DAEMON_PORT", "not a port");
        assert_eq!(daemon_port(), DEFAULT_DAEMON_PORT);
        std::env::remove_var("ENVOYDEV_DAEMON_PORT");
    }

    #[test]
    fn a_claim_for_another_product_is_never_adopted() {
        // The one field whose mismatch would mean attaching to — or killing — a stranger's daemon.
        let dir = std::env::temp_dir().join("envoydev-claim-test");
        let _ = create_dir_all(&dir);
        let file = dir.join("daemon.json");

        let mut handle = File::create(&file).expect("write");
        write!(
            handle,
            r#"{{"product":"EnvoyMesh","instanceId":"x","pid":1,"host":"127.0.0.1","port":4770,"path":"/ws"}}"#
        )
        .expect("write claim");
        drop(handle);
        assert!(read_claim(&file).is_none(), "another product's daemon must not be adopted");

        let mut handle = File::create(&file).expect("write");
        write!(
            handle,
            r#"{{"product":"EnvoyDev","instanceId":"x","pid":1,"host":"127.0.0.1","port":4770,"path":"/ws","somethingNew":true}}"#
        )
        .expect("write claim");
        drop(handle);
        // A field the shell has never heard of must not stop it reading the claim: the claim is the
        // daemon's file, and it will grow.
        assert!(read_claim(&file).is_some());

        let _ = std::fs::remove_file(&file);
    }

    /// A claim as the daemon writes it, with the fields this test turns on.
    fn claim(pid: u32, managed_by: &str) -> DaemonClaim {
        DaemonClaim {
            product: PRODUCT_NAME.to_string(),
            instance_id: "i-1".to_string(),
            pid,
            host: "127.0.0.1".to_string(),
            port: 4770,
            path: "/ws".to_string(),
            started_at: String::new(),
            version: String::new(),
            managed_by: managed_by.to_string(),
        }
    }

    #[test]
    fn a_log_is_rotated_once_it_passes_the_cap() {
        // The boundary is the cap itself: a file exactly at the cap is left alone, one byte past it is not.
        assert!(!should_rotate(0, 100));
        assert!(!should_rotate(100, 100));
        assert!(should_rotate(101, 100));
    }

    #[test]
    fn quitting_stops_the_daemon_we_started_and_the_one_we_only_attached_to() {
        // The same pid is one stop. An attached daemon is still ours to stop. Pid 0 is not a process.
        let ours = claim(10, "app");
        assert_eq!(daemon_pids_to_stop(Some(10), Some(&ours)), vec![10]);
        assert_eq!(daemon_pids_to_stop(None, Some(&ours)), vec![10]);
        assert_eq!(daemon_pids_to_stop(Some(10), None), vec![10]);
        assert_eq!(daemon_pids_to_stop(Some(10), Some(&claim(11, "app"))), vec![10, 11]);
        assert!(daemon_pids_to_stop(Some(0), Some(&claim(0, "app"))).is_empty());
        assert!(daemon_pids_to_stop(None, None).is_empty());
    }

    /**
     * **A daemon a supervisor owns is not ours to stop.**
     *
     * This is the whole reason the claim carries `managedBy`: service mode exists so the host keeps answering
     * when no window is open, and a shell that quit and killed it would take the phone's host down with it. The
     * child *we* spawned is still stopped — that process is ours and serves nobody — and a claim written before
     * the field existed (or with a value from a future version) reads as ours, because the safe reading is the
     * behaviour that shipped.
     */
    #[test]
    fn a_service_managed_daemon_survives_the_window_quitting() {
        let supervised = claim(42, "service");
        assert!(daemon_pids_to_stop(None, Some(&supervised)).is_empty());
        assert!(daemon_pids_to_stop(Some(0), Some(&supervised)).is_empty());
        // …but a child this app actually spawned is still reaped.
        assert_eq!(daemon_pids_to_stop(Some(7), Some(&supervised)), vec![7]);
        // An unknown value is a claim from a version we do not know: read it as ours.
        assert_eq!(daemon_pids_to_stop(None, Some(&claim(42, ""))), vec![42]);
        assert_eq!(daemon_pids_to_stop(None, Some(&claim(42, "something-new"))), vec![42]);
    }

    #[test]
    fn pid_zero_is_never_a_running_daemon() {
        // The shell calls this on a claim written by a daemon that may have crashed; pid 0 is never
        // a real process and must not panic.
        assert!(!is_alive(0));
    }

    /// A child that has exited and not been reaped is **not** a running daemon, and this is a real zombie
    /// rather than a simulated one: `Command::spawn` makes the test process the parent, the child exits
    /// immediately, and nothing reaps it until the `wait` at the end.
    ///
    /// The mutation this fails on is the one-line liveness probe (`kill -0` alone): it answers *alive* for a
    /// zombie, so the shell would hand a window a claim naming a daemon that is already dead — the window then
    /// reports a daemon that is not answering, which is the most expensive kind of wrong this file can be.
    #[cfg(unix)]
    #[test]
    fn a_child_that_exited_but_was_not_reaped_is_not_a_running_daemon() {
        let mut child = Command::new("sleep")
            .arg("0")
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .expect("spawn a child that exits at once");
        let pid = child.id();

        // Until it is reaped it is a zombie, and `kill -0` still answers yes — which is the state the shell is
        // in after a daemon dies while a window is open.
        std::thread::sleep(Duration::from_millis(400));
        assert!(is_zombie(pid), "the child should still be a zombie at this point");
        assert!(!is_alive(pid), "a zombie is not a running daemon");

        // Reap it, so the test leaves no process table entry behind and the next assertion is about the
        // *other* branch: a pid whose process is genuinely gone.
        let _ = child.wait();
        assert!(!is_alive(pid));
    }
}
