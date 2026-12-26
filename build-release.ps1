<#
  Builds the Halo deliverables in one command:
    - the NSIS installer (per-user, no administrator rights)
    - a zipped portable .exe
    - SHA256SUMS.txt (SHA-256 checksums)

  Usage (normal PowerShell, from the project root):
      powershell -ExecutionPolicy Bypass -File .\build-release.ps1

  Options:
      -SkipBuild   reuse the latest build (does not run "tauri build" again)
#>
[CmdletBinding()]
param([switch]$SkipBuild)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

# --- Checks ---------------------------------------------------------------
foreach ($cmd in @("node", "npm", "cargo")) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    throw "'$cmd' not found. Install Node.js and Rust, then reopen the terminal."
  }
}
if (-not (Test-Path (Join-Path $root "src-tauri\icons\icon.ico"))) {
  throw "Icons are missing. Run first: npm run tauri icon app-icon.png"
}

$conf    = Get-Content (Join-Path $root "src-tauri\tauri.conf.json") -Raw | ConvertFrom-Json
$version = $conf.version
$product = $conf.productName
Write-Host "== $product $version ==" -ForegroundColor Cyan

# --- Build (once: produces both the .exe and the NSIS installer) -----------
if (-not $SkipBuild) {
  Push-Location $root
  try {
    if (-not (Test-Path "node_modules")) { npm install; if ($LASTEXITCODE -ne 0) { throw "npm install failed." } }
    npm run tauri build
    if ($LASTEXITCODE -ne 0) { throw "The build failed." }
  } finally { Pop-Location }
}

$exe = Join-Path $root "src-tauri\target\release\halo.exe"
if (-not (Test-Path $exe)) { throw "halo.exe not found: $exe" }

$nsisDir = Join-Path $root "src-tauri\target\release\bundle\nsis"
$setup = Get-ChildItem $nsisDir -Filter "*-setup.exe" -ErrorAction SilentlyContinue |
         Where-Object { $_.Name -like "*$version*" } |
         Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $setup) { throw "NSIS installer not found in $nsisDir (version $version)." }

# --- Output folder: release\<version>\ -------------------------------------
$outDir = Join-Path $root "release\$version"
if (Test-Path $outDir) { Remove-Item $outDir -Recurse -Force }
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

# Installer
Copy-Item $setup.FullName (Join-Path $outDir $setup.Name)

# Portable version
$portableName = "${product}_${version}_x64_portable"
$stage = Join-Path ([System.IO.Path]::GetTempPath()) "$portableName-$([guid]::NewGuid().ToString('N'))"
$stageApp = Join-Path $stage $portableName
New-Item -ItemType Directory -Path $stageApp -Force | Out-Null
Copy-Item $exe (Join-Path $stageApp "$product.exe")
if (Test-Path (Join-Path $root "LICENSE")) { Copy-Item (Join-Path $root "LICENSE") $stageApp }

$readme = @"
$product $version - portable version
=====================================

Launch: double-click $product.exe. No installation, no administrator rights.
Start drawing: Ctrl + Shift + Space.   Quit: Ctrl + Shift + Q, or right-click the tray icon.

Settings are stored in %LOCALAPPDATA%\$($conf.identifier).
To remove Halo: close it, then delete this folder (and the settings folder above).

If Windows shows "Windows protected your PC" (unsigned file):
click "More info", then "Run anyway".
Check integrity with SHA256SUMS.txt:  Get-FileHash .\$product.exe -Algorithm SHA256

Author: Sebastien Roux - MIT License

-------------------------------------
Version portable (francais)

Lancement : double-cliquez sur $product.exe. Aucune installation, aucun droit administrateur.
Activer le dessin : Ctrl + Maj + Espace.   Quitter : Ctrl + Maj + Q, ou clic droit sur l'icone de la zone de notification.
Reglages : %LOCALAPPDATA%\$($conf.identifier). Pour supprimer Halo : fermez-le et supprimez ce dossier.
Si Windows affiche "Windows a protege votre ordinateur" : "Informations complementaires", puis "Executer quand meme".
"@
Set-Content -Path (Join-Path $stageApp "README.txt") -Value $readme -Encoding UTF8

$zip = Join-Path $outDir "$portableName.zip"
Compress-Archive -Path $stageApp -DestinationPath $zip -CompressionLevel Optimal
Remove-Item $stage -Recurse -Force

# --- SHA-256 checksums (compatible with `sha256sum -c`) ---------------------
$lines = foreach ($f in (Get-ChildItem $outDir -File | Sort-Object Name)) {
  $hash = (Get-FileHash $f.FullName -Algorithm SHA256).Hash.ToLower()
  "$hash *$($f.Name)"
}
$sums = Join-Path $outDir "SHA256SUMS.txt"
[System.IO.File]::WriteAllText($sums, (($lines -join "`n") + "`n"), (New-Object System.Text.UTF8Encoding($false)))

# --- Summary ----------------------------------------------------------------
Write-Host ""
Write-Host "Output folder: $outDir" -ForegroundColor Green
Get-ChildItem $outDir -File | ForEach-Object { "{0,-45} {1,8:N1} MB" -f $_.Name, ($_.Length / 1MB) }
Write-Host ""
Write-Host "SHA-256:" -ForegroundColor Green
Get-Content $sums
