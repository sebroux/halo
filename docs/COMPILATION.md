# Halo : compilation et distribution

[English version](BUILD.md)

## 1. Prérequis (Windows 10/11)
- **Build Tools Visual Studio** avec la charge de travail « Développement Desktop en C++ » (inclut le SDK Windows)
- **Rust** (≥ 1.77) via https://rustup.rs
- **Node.js** ≥ 18 (LTS)
- WebView2 : déjà présent sur Windows 10/11

Fermez et rouvrez le terminal après installation. Vérification : `rustc --version`, `node --version`.

## 2. Développement
```powershell
npm install
npm run tauri icon app-icon.png   # une seule fois : génère les icônes
npm run dev
```
La première compilation Rust dure 5 à 15 minutes ; les suivantes quelques secondes.

## 3. Livrables : installeur + portable
```powershell
powershell -ExecutionPolicy Bypass -File .\build-release.ps1
```
Produit dans `release\<version>\` :
- `Halo_<version>_x64-setup.exe` : installeur NSIS par utilisateur (sans droits administrateur)
- `Halo_<version>_x64_portable.zip` : `Halo.exe` + licence + `README.txt` (anglais et français)
- `SHA256SUMS.txt` : sommes de contrôle (compatible `sha256sum -c`)

Option `-SkipBuild` : réutilise la dernière compilation.

## 4. Paquet MSIX
```powershell
# 1re fois, PowerShell ADMINISTRATEUR : certificat de test
powershell -ExecutionPolicy Bypass -File .\msix\build-msix.ps1 -CreateCert
# ensuite, PowerShell normal
powershell -ExecutionPolicy Bypass -File .\msix\build-msix.ps1
```
Génère `msix\out\Halo_<version>_x64.msix` signé. Installation : `Add-AppxPackage <fichier>`.
Le manifeste déclare `runFullTrust` (raccourcis globaux, capture, suivi souris) et une `StartupTask`
pour le démarrage automatique. Le certificat de test ne sert que sur votre machine.

## 5. Signature de code
| Option | Remarques |
|---|---|
| SignPath Foundation | Gratuit pour l'open source (licence OSI, dépôt public) ; signature via pipeline CI |
| Microsoft Store | Le Store signe le paquet ; frais d'inscription développeur |
| Azure Artifact Signing | Environ 10 $/mois ; organisations UE/US/CA/UK, particuliers US/CA seulement |
| Certificat OV/IV (DigiCert, Sectigo, SSL.com…) | Payant, validité plafonnée à 458 jours depuis mars 2026 |

Sans signature, SmartScreen affiche un avertissement ; la réputation se construit avec le temps.

Les versions peuvent aussi être construites par GitHub Actions (`.github/workflows/release.yml`) quand on pousse un tag comme `v0.3.0`.

## 6. Numéro de version
À garder identique dans : `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `package.json`.
La date de compilation est ajoutée automatiquement (`src-tauri/build.rs`).

## 7. Architecture
```
halo/
├─ src/                 Interface (HTML/CSS/JS sans dépendance)
│  ├─ index.html        Canvas « ink » (annotations) et « fx » (effets), barre d'outils, panneau
│  ├─ style.css
│  └─ main.js           Outils, rendu, raccourcis, réglages, À propos, traductions (EN/FR)
├─ src-tauri/           Partie native (Rust)
│  ├─ src/main.rs       Fenêtre overlay, zone de notification, suivi souris, capture, presse-papiers
│  ├─ build.rs          Date de compilation
│  ├─ tauri.conf.json   Configuration Tauri et installeur
│  └─ capabilities/     Permissions de la fenêtre
├─ msix/                Manifeste et script MSIX
├─ build-release.ps1    Installeur + portable + SHA-256
└─ docs/                Documentation
```
Commandes Rust exposées à l'interface : `list_monitors`, `current_monitor_index`, `move_to_monitor`,
`capture_screen`, `save_and_copy`, `startup_state`, `startup_set`, `about_info`, `set_tray_language`.
Le front reçoit les événements `cursor` (position/boutons de la souris) et `menu` (zone de notification).

## 8. Traductions
Les textes de l'interface sont dans l'objet `I18N` en haut de `src/main.js` (`en` et `fr`) ; les libellés
de la zone de notification dans `tray_label()` (`src-tauri/src/main.rs`). Pour ajouter une langue : ajouter
un bloc dans les deux et une entrée dans `LANGS`.

## 9. Contribuer
Les contributions sont bienvenues (issues, pull requests). Gardez le code sans dépendance côté
interface et testez sur Windows 10 et 11.

## 10. Auteur et licence
**Sébastien Roux** · [Licence MIT](../LICENSE)
