# Halo: user guide

[Version française](GUIDE_UTILISATEUR.md)

## 1. How it works
Halo puts a transparent full-screen layer on top of your applications. It has two states:

- **Drawing mode**: the layer captures mouse and keyboard, and the toolbar appears.
- **Pass-through mode** (default): clicks go to the application underneath. Your annotations
  stay visible, and pointer effects (laser, spotlight, magnifier, halo) keep following the cursor.

Halo's icon lives in the system tray (next to the clock): right-click it for the menu.

## 2. Getting started
1. Launch Halo (installer or portable version).
2. Press `Ctrl+Shift+Space`: the toolbar appears at the bottom of the screen.
3. Draw. Press `Esc` (or the ✓ button) to go back to pass-through mode.
4. `Ctrl+Shift+Q` quits Halo.

## 3. Shortcuts
### Global (work everywhere, customizable)
| Action | Default |
|---|---|
| Toggle drawing | `Ctrl+Shift+Space` |
| Laser pointer | `Ctrl+Shift+L` |
| Spotlight | `Ctrl+Shift+S` |
| Magnifier | `Ctrl+Shift+M` |
| White / black board | `Ctrl+Shift+W` |
| Annotated screenshot | `Ctrl+Shift+P` |
| Quit | `Ctrl+Shift+Q` |

Laser, spotlight and magnifier are **toggles**: pressing the shortcut again turns them off and returns to the last drawing tool.

### In drawing mode
| Key | Effect |
|---|---|
| `1` to `0` | Pen, highlighter, arrow, rectangle, text, step, pixelate, spotlight, laser, magnifier |
| `Ctrl+Z` | Undo |
| `Delete` or `Backspace` | Clear everything |
| `Esc` | Close the open panel, otherwise finish drawing |
| Mouse wheel | Spotlight size, magnifier zoom |

## 4. Tools
| Tool | Usage |
|---|---|
| **Pen** | Freehand. With a stylus, thickness follows pressure. |
| **Highlighter** | Wide translucent stroke. |
| **Arrow / Rectangle** | Click and drag. |
| **Text** | Click, type, `Enter` to confirm (`Esc` cancels). |
| **Numbered step** | Each click places ①, ②, ③… in order. |
| **Pixelate** | Click and drag over an area: it is pixelated (frozen screen image). |
| **Spotlight** | Dims the screen around the cursor. |
| **Laser** | Glowing dot with a fading trail. |
| **Magnifier** | Zoom around the cursor (image frozen at activation). |

Toolbar, second row: **5 colors**, **thickness** (3 levels), **self-erasing strokes**
(hourglass), undo, clear all, **white/black board**, **screenshot**, **settings**, done.

## 5. Annotated screenshot
`Ctrl+Shift+P` (or the camera button) saves the screen with your annotations to
`Pictures\Halo\halo-YYYYMMDD-HHMMSS.png` **and** copies it to the clipboard (ready to paste).
For a fraction of a second the layer is hidden so the bare screen can be captured.

## 6. White / black board
`Ctrl+Shift+W` replaces the screen with a plain background (white, then black, then back to the screen).
When you leave drawing mode the background disappears and **whatever was drawn on it is discarded**.
Take a screenshot first if you want to keep it.

## 7. Settings
Gear button in the toolbar, or tray menu → *Settings…*

- **Global shortcuts**: click a shortcut, then press the new combination (at least Ctrl, Alt or Shift + a letter, a digit or F1–F12).
- **Spotlight size**, **magnifier zoom**, **self-erase delay** (3, 5, 8 or 15 s).
- **Cursor halo and click ripples**.
- **Start with Windows**.
- **Language**: English (default) or Français. The change is immediate, including the tray menu.
- **Annotated screen** (multi-monitor). Switching screens clears annotations.
- **About Halo**: version, build date, author, license.

Settings are stored in `%LOCALAPPDATA%\org.halo.app`.

## 8. Tray menu
Draw (on / off) · Laser pointer · Spotlight · Magnifier · White / black board · Annotated screenshot · Next display · Settings… · About Halo · Quit Halo.

## 9. Install and uninstall
- **Installer**: installs for the current user, no administrator rights. Uninstall from *Settings → Apps*.
- **Portable**: unzip anywhere; to remove, close Halo and delete the folder (and `%LOCALAPPDATA%\org.halo.app` for settings).

## 10. Troubleshooting
| Problem | What to try |
|---|---|
| "Shortcut unavailable" | Another application already uses that combination: pick another one in settings. |
| Windows shows "Windows protected your PC" | Unsigned file: *More info → Run anyway*. |
| Laser / spotlight / halo don't follow the cursor | Global mouse tracking may have failed; restart Halo. Effects still work in drawing mode. |
| Magnifier or pixelate shows stale content | They use a frozen image: select the tool again to refresh it. |
| The layer covers the wrong screen | Tray menu → *Next display*, or settings → annotated screen. |
| Screenshot fails | Retry; check that your *Pictures* folder is writable. |
| Start with Windows refused | Windows Settings → Apps → Startup: allow Halo. |

## 11. Known limitations
- Windows 10/11 only for now.
- Magnifier and pixelate rely on a frozen screen image.
- The interface is available in English and French only.

## 12. About
Halo is created by **Sébastien Roux** and released under the MIT license.
