<#
  Builds a signed MSIX package for Halo.

  First time (administrator PowerShell):
      powershell -ExecutionPolicy Bypass -File .\msix\build-msix.ps1 -CreateCert
  Afterwards (normal PowerShell):
      powershell -ExecutionPolicy Bypass -File .\msix\build-msix.ps1

  Prerequisites: Node.js, Rust, and the Windows SDK (included in the
  "Desktop development with C++" workload of Visual Studio Build Tools).
#>
[CmdletBinding()]
param(
  [string]$Publisher = "CN=Halo Dev",              # must match the signing certificate
  [string]$PublisherDisplayName = "Sébastien Roux",
  [string]$IdentityName = "Halo.App",
  [string]$CertThumbprint,                         # otherwise read from msix\cert-thumbprint.txt
  [switch]$CreateCert,                             # creates a TEST certificate and trusts it (admin)
  [switch]$SkipBuild                               # reuse the already built halo.exe
)

$ErrorActionPreference = "Stop"
$root      = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$outDir    = Join-Path $PSScriptRoot "out"
$stage     = Join-Path $PSScriptRoot "staging"
$thumbFile = Join-Path $PSScriptRoot "cert-thumbprint.txt"
$exe       = Join-Path $root "src-tauri\target\release\halo.exe"

function Find-SdkTool([string]$name) {
  $bases = @("${env:ProgramFiles(x86)}\Windows Kits\10\bin", "$env:ProgramFiles\Windows Kits\10\bin")
  foreach ($b in $bases) {
    if (Test-Path $b) {
      $f = Get-ChildItem $b -Recurse -Filter $name -ErrorAction SilentlyContinue |
           Where-Object { $_.FullName -match '\\x64\\' } | Sort-Object FullName -Descending | Select-Object -First 1
      if ($f) { return $f.FullName }
    }
  }
  throw "$name not found. Install the Windows SDK (the Desktop development with C++ workload of the Build Tools)."
}

# -- 1. Test certificate (once) ---------------------------------------
if ($CreateCert) {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) { throw "-CreateCert must be run in an ADMINISTRATOR PowerShell (to trust the certificate)." }
  $cert = New-SelfSignedCertificate -Type Custom -Subject $Publisher -KeyUsage DigitalSignature `
            -FriendlyName "Halo (test certificate)" -CertStoreLocation "Cert:\CurrentUser\My" `
            -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
  $cer = Join-Path $PSScriptRoot "halo-test.cer"
  Export-Certificate -Cert $cert -FilePath $cer | Out-Null
  Import-Certificate -FilePath $cer -CertStoreLocation "Cert:\LocalMachine\TrustedPeople" | Out-Null
  Set-Content -Path $thumbFile -Value $cert.Thumbprint
  Write-Host "Test certificate created and trusted: $($cert.Thumbprint)" -ForegroundColor Green
}

if (-not $CertThumbprint) {
  if (Test-Path $thumbFile) { $CertThumbprint = (Get-Content $thumbFile -Raw).Trim() }
  else { throw "No certificate. Run the script with -CreateCert first (administrator PowerShell), or pass -CertThumbprint." }
}
$certItem = Get-Item "Cert:\CurrentUser\My\$CertThumbprint" -ErrorAction Stop
$Publisher = $certItem.Subject        # the manifest publisher MUST be identical to the certificate's

# -- 2. Build ----------------------------------------------------------
if (-not $SkipBuild) {
  Push-Location $root
  try { npm run tauri build -- --no-bundle; if ($LASTEXITCODE -ne 0) { throw "The build failed." } }
  finally { Pop-Location }
}
if (-not (Test-Path $exe)) { throw "halo.exe not found: $exe" }

# -- 3. 4-part version (e.g. 0.3.0 -> 0.3.0.0) -------------------------
$pkg = Get-Content (Join-Path $root "package.json") -Raw | ConvertFrom-Json
$parts = @($pkg.version.Split('.')); while ($parts.Count -lt 4) { $parts += '0' }
$version = ($parts[0..3]) -join '.'

# -- 4. Staging folder: exe + icons + manifest -------------------------
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path "$stage\Assets" -Force | Out-Null
Copy-Item $exe $stage

Add-Type -AssemblyName System.Drawing
function New-Asset([string]$src, [string]$dest, [int]$w, [int]$h) {
  $img = [System.Drawing.Image]::FromFile($src)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)
  $side = [Math]::Min($w, $h) * 0.9
  $g.DrawImage($img, [single](($w - $side) / 2), [single](($h - $side) / 2), [single]$side, [single]$side)
  $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
}
$icon = Join-Path $root "app-icon.png"
New-Asset $icon "$stage\Assets\StoreLogo.png"          50  50
New-Asset $icon "$stage\Assets\Square44x44Logo.png"    44  44
New-Asset $icon "$stage\Assets\Square150x150Logo.png" 150 150
New-Asset $icon "$stage\Assets\Wide310x150Logo.png"   310 150

$esc = { param($s) [System.Security.SecurityElement]::Escape($s) }
$manifest = (Get-Content (Join-Path $PSScriptRoot "AppxManifest.template.xml") -Raw -Encoding UTF8).
  Replace("{{IDENTITY_NAME}}", (& $esc $IdentityName)).
  Replace("{{PUBLISHER}}", (& $esc $Publisher)).
  Replace("{{PUBLISHER_DISPLAY_NAME}}", (& $esc $PublisherDisplayName)).
  Replace("{{VERSION}}", $version)
[System.IO.File]::WriteAllText("$stage\AppxManifest.xml", $manifest, (New-Object System.Text.UTF8Encoding($false)))

# -- 5. Packaging and signing -------------------------------------------
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
$msix = Join-Path $outDir "Halo_${version}_x64.msix"
if (Test-Path $msix) { Remove-Item $msix -Force }

& (Find-SdkTool "makeappx.exe") pack /d $stage /p $msix /o
if ($LASTEXITCODE -ne 0) { throw "makeappx failed." }
& (Find-SdkTool "signtool.exe") sign /fd SHA256 /sha1 $CertThumbprint $msix
if ($LASTEXITCODE -ne 0) { throw "signtool failed." }

Write-Host ""
Write-Host "MSIX ready: $msix" -ForegroundColor Green
Write-Host "Install     : Add-AppxPackage `"$msix`""
Write-Host "Uninstall   : Get-AppxPackage $IdentityName | Remove-AppxPackage"
