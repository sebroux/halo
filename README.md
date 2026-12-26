# Halo

**English** · [Français](README.fr.md)

Open-source screen annotation for Windows: draw, point, spotlight and magnify on top of any
application, slide or video call. Original project (code, name and visuals are independent of any
existing software), built with [Tauri 2](https://tauri.app).

## Features
**Guide the eye** (works even when clicks pass through the overlay)
- Laser pointer with a fading trail
- Spotlight (dims the screen around the cursor) and magnifier
- Cursor halo and click ripples (optional)

**Annotate**
- Pen (pressure-sensitive with a stylus), highlighter, arrow, rectangle
- Text and numbered steps (①②③)
- Pixelate a zone to hide sensitive information
- Self-erasing strokes, white / black board
- Annotated screenshot: saved to *Pictures\Halo* and copied to the clipboard

**Comfort**
- Tray icon with a full menu, customizable global shortcuts
- Multi-monitor support, optional start with Windows
- "About" dialog (version, build date, author)
- Interface in English (default) or French, switchable in the settings

## Install
Windows 10/11, 64-bit. No administrator rights needed.

| Option | What it is |
|---|---|
| `Halo_<version>_x64-setup.exe` | Per-user installer (no UAC prompt) |
| `Halo_<version>_x64_portable.zip` | Unzip and run `Halo.exe`, nothing to install |

Verify downloads with `SHA256SUMS.txt`. If Windows SmartScreen warns about an unsigned file, choose
*More info → Run anyway*.

## Quick start
Press **Ctrl + Shift + Space** to start drawing, **Esc** to finish. Everything else is in the
[user guide](docs/USER_GUIDE.md).

| Action | Default shortcut |
|---|---|
| Toggle drawing | `Ctrl+Shift+Space` |
| Laser / Spotlight / Magnifier | `Ctrl+Shift+L` / `S` / `M` |
| White / black board | `Ctrl+Shift+W` |
| Annotated screenshot | `Ctrl+Shift+P` |
| Quit | `Ctrl+Shift+Q` |

## Documentation
- [User guide](docs/USER_GUIDE.md) · [Guide utilisateur](docs/GUIDE_UTILISATEUR.md)
- [Build & packaging](docs/BUILD.md) · [Compilation et distribution](docs/COMPILATION.md)
- PDF: [English](docs/pdf/Halo_Documentation_EN.pdf) · [Français](docs/pdf/Halo_Documentation_FR.pdf)

## Build from source
```powershell
npm install
npm run tauri icon app-icon.png   # once
npm run dev
```
Prerequisites and release packaging: see [docs/BUILD.md](docs/BUILD.md).

## Code signing policy
Halo has applied to the SignPath Foundation open-source programme; releases are unsigned until it is accepted.
See the [code signing policy and privacy statement](CODE_SIGNING_POLICY.md).

## Author & license
Created by **Sébastien Roux**. Released under the [MIT License](LICENSE).
