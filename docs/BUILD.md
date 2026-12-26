# Halo: build and packaging

[Version française](COMPILATION.md)

## 1. Prerequisites (Windows 10/11)
- **Visual Studio Build Tools** with the "Desktop development with C++" workload (includes the Windows SDK)
- **Rust** (≥ 1.77) from https://rustup.rs
- **Node.js** ≥ 18 (LTS)
- WebView2: already present on Windows 10/11

Close and reopen your terminal after installing. Check with `rustc --version` and `node --version`.

## 2. Development
```powershell
npm install
npm run tauri icon app-icon.png   # once: generates icons
npm run dev
```
The first Rust build takes 5–15 minutes; later ones take seconds.

## 3. Deliverables: installer + portable
```powershell
powershell -ExecutionPolicy Bypass -File .\build-release.ps1
```
Outputs to `release\<version>\`:
- `Halo_<version>_x64-setup.exe`: per-user NSIS installer (no administrator rights)
- `Halo_<version>_x64_portable.zip`: `Halo.exe` + license + `README.txt` (English and French)
- `SHA256SUMS.txt`: checksums (compatible with `sha256sum -c`)

`-SkipBuild` reuses the latest build.

## 4. MSIX package
```powershell
# First time, ADMINISTRATOR PowerShell: test certificate
powershell -ExecutionPolicy Bypass -File .\msix\build-msix.ps1 -CreateCert
# then, normal PowerShell
powershell -ExecutionPolicy Bypass -File .\msix\build-msix.ps1
```
Creates a signed `msix\out\Halo_<version>_x64.msix`. Install with `Add-AppxPackage <file>`.
The manifest declares `runFullTrust` (global shortcuts, screen capture, mouse tracking) and a
`StartupTask` for start-with-Windows. The test certificate only works on your machine.

## 5. Code signing
| Option | Notes |
|---|---|
| SignPath Foundation | Free for open source (OSI license, public repo); signing through a CI pipeline |
| Microsoft Store | The Store signs the package; developer registration fee |
| Azure Artifact Signing | About $10/month; organizations in EU/US/CA/UK, individuals in US/CA only |
| OV/IV certificate (DigiCert, Sectigo, SSL.com…) | Paid; validity capped at 458 days since March 2026 |

Unsigned files trigger a SmartScreen warning; reputation builds over time.

Releases can also be built by GitHub Actions (`.github/workflows/release.yml`) when you push a tag such as `v0.3.0`.

## 6. Version number
Keep identical in: `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `package.json`.
The build date is added automatically (`src-tauri/build.rs`).

## 7. Architecture
```
halo/
├─ src/                 UI (dependency-free HTML/CSS/JS)
│  ├─ index.html        "ink" canvas (annotations), "fx" canvas (effects), toolbar, panel
│  ├─ style.css
│  └─ main.js           Tools, rendering, shortcuts, settings, About, translations (EN/FR)
├─ src-tauri/           Native side (Rust)
│  ├─ src/main.rs       Overlay window, tray, mouse tracking, capture, clipboard
│  ├─ build.rs          Build date
│  ├─ tauri.conf.json   Tauri and installer configuration
│  └─ capabilities/     Window permissions
├─ msix/                MSIX manifest and script
├─ build-release.ps1    Installer + portable + SHA-256
└─ docs/                Documentation
```
Rust commands exposed to the UI: `list_monitors`, `current_monitor_index`, `move_to_monitor`,
`capture_screen`, `save_and_copy`, `startup_state`, `startup_set`, `about_info`, `set_tray_language`.
The front end receives the `cursor` (mouse position/buttons) and `menu` (tray) events.

## 8. Translations
UI strings live in the `I18N` object at the top of `src/main.js` (`en` and `fr`); tray labels are in
`tray_label()` in `src-tauri/src/main.rs`. To add a language, add a block to both and an entry to `LANGS`.

## 9. Contributing
Contributions are welcome (issues, pull requests). Keep the UI dependency-free and test on
Windows 10 and 11.

## 10. Author and license
**Sébastien Roux** · [MIT License](../LICENSE)
