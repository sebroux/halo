# Code signing policy

## Status
Halo has applied to the [SignPath Foundation](https://signpath.org/) open-source code signing programme.
**Until the application is accepted and signing is enabled, all releases are unsigned** and Windows
SmartScreen may show a warning. Unsigned files must not be presented as signed releases.

> After acceptance, replace this status with the exact wording given by SignPath:
> *Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).*

## Project and roles
- Source repository: https://github.com/sebroux/halo
- Author, committer and reviewer: **Sébastien Roux** ([@sebroux](https://github.com/sebroux))
- Signing approver: **Sébastien Roux**
- Everyone with repository or signing access must use multi-factor authentication on GitHub and SignPath.
- Changes from contributors without direct commit access are reviewed before they are merged.

## What is signed
Only Halo binaries built from this repository's own source and build scripts:
- the NSIS installer (`Halo_<version>_x64-setup.exe`)
- the portable executable (`halo.exe`, shipped as `Halo.exe` in the portable zip)

Third-party components are never re-signed with Halo's signing policy, and no other project's
binaries are submitted for signing.

## Build and release process
1. A release is a Git tag `vX.Y.Z` on a commit of the public repository.
2. The release is built by GitHub Actions on **GitHub-hosted runners** (`.github/workflows/release.yml`).
3. The unsigned build is uploaded as a workflow artifact and submitted to SignPath, which verifies the build origin.
4. **Each signing request is approved manually** by the approver, after checking the source revision and artifacts.
5. Signed files are published unchanged on GitHub Releases together with a SHA-256 checksum file.

Verify a signature with: `signtool verify /pa /all /v Halo_<version>_x64-setup.exe`
(the signer must be SignPath Foundation).

## Privacy policy
Halo does not collect, store remotely or transmit personal data. It has no telemetry, and Halo itself makes
no network requests. Screen capture and global mouse/keyboard-shortcut tracking are used only locally to provide
the features you trigger. Screenshots are saved on your computer (`Pictures\Halo`) and optionally copied to the
clipboard; settings are stored in `%LOCALAPPDATA%\org.halo.app`.

## System changes
- The installer is per-user and needs no administrator rights; it provides an uninstaller (*Settings → Apps*).
- Starting with Windows is **off by default** and only enabled by the user in the settings.

## Reporting problems
Open an issue in the repository. If a signing credential, workflow or artifact is suspected to be compromised,
releases are stopped, the affected build is investigated, and SignPath Foundation is notified.
