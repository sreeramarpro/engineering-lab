# 06 — Package Management on Ubuntu / Debian

## Essential Concepts

- **Layered Architecture (`dpkg(1)` -> `apt-get(8)` / `apt(8)`):**
  - `dpkg(1)`: Low-level `.deb` package installer/remover; manages local package state and unpacking/configuration, without remote dependency fetching.
  - `apt-get(8)`: Stable CLI utility recommended for scripts and automation.
  - `apt(8)`: Interactive end-user frontend; `man 8 apt` explicitly warns its CLI output/behavior may change between versions and recommends `apt-get(8)`/`apt-cache(8)` in scripts.
- **DEB822 Repository Format (`sources.list(5)` / `ubuntu.sources`):** Supported by `apt` since version 1.1 and adopted as the default in Ubuntu 24.04 LTS at `/etc/apt/sources.list.d/ubuntu.sources`. **Legacy one-line `.list` files remain supported and usable in Ubuntu 24.04** alongside `.sources`.
- **Cryptographic Trust & `Signed-By` Scope:** `apt-key` and global `/etc/apt/trusted.gpg` trusted *any* key in the global keyring for *any* configured repository. Scoping keys per stanza via `Signed-By` (e.g., `/usr/share/keyrings/ubuntu-archive-keyring.gpg` or `/etc/apt/keyrings/*.gpg`) enforces trust boundaries so a third-party key cannot sign packages for core Ubuntu archives.
- **Snap vs. APT:** Ubuntu integrates Snap packages alongside `.deb`/APT; `snapd` requires `systemd` when run under WSL2.

## Authoritative Sources & Versions

- `apt(8)` — Ubuntu 24.04 Noble Manpages & local `man 8 apt` (`APT 2.8.3`, `SCRIPT USAGE AND DIFFERENCES FROM OTHER APT TOOLS`): https://manpages.ubuntu.com/manpages/noble/man8/apt.8.html
- `apt-get(8)` — Ubuntu 24.04 Noble Manpages: https://manpages.ubuntu.com/manpages/noble/man8/apt-get.8.html
- `dpkg(1)` — Ubuntu 24.04 Noble Manpages: https://manpages.ubuntu.com/manpages/noble/man1/dpkg.1.html
- Local `man 5 sources.list` (`DEB822-STYLE FORMAT`) on Ubuntu 24.04.5 LTS.
- Observed package versions (2026-12-15): `apt 2.8.3`, `dpkg 1.22.6ubuntu6.6`.

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| `dpkg`, `apt`, `apt-get`, `.deb` | Debian / Ubuntu-specific | Not on RHEL/Fedora (`rpm`/`dnf`) or Alpine (`apk`) |
| `/etc/apt/sources.list.d/ubuntu.sources` (DEB822 default) | Ubuntu 24.04+ default | Legacy `.list` files remain valid and supported |
| `apt-key` deprecation + `Signed-By` per-repo keyrings | Modern Debian / Ubuntu | Enforces per-repository cryptographic trust boundaries |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PKG-01 | `dpkg(1)` is the medium-level Debian package manager handling `.deb` installation, removal, and inspection. | **A, B** | Ubuntu Noble `dpkg(1)`; `dpkg-query` (`dpkg 1.22.6ubuntu6.6`) (2026-12-15) | Ubuntu 24.04.5 LTS | Verified. |
| PKG-02 | `apt(8)` is designed as an end-user tool whose CLI behavior is not guaranteed stable across versions; `apt-get(8)` and `apt-cache(8)` should be preferred in scripts. | **A, B** | Local `man 8 apt` `SCRIPT USAGE AND DIFFERENCES FROM OTHER APT TOOLS` (`APT 2.8.3`); `apt(8)` (2026-12-15) | Ubuntu 24.04.5 LTS (`apt 2.8.3`) | Verified. |
| PKG-03 | Ubuntu 24.04.5 defaults to DEB822 format in `/etc/apt/sources.list.d/ubuntu.sources` (with `/etc/apt/sources.list` containing a pointer comment), while one-line `.list` files remain supported in `sources.list(5)`. | **A, B, F** | Local `man 5 sources.list` `DEB822-STYLE FORMAT`; inspected `/etc/apt/sources.list` & `/etc/apt/sources.list.d/ubuntu.sources` (2026-12-15) | Ubuntu 24.04.5 LTS | Verified. Corrected to state legacy `.list` files remain usable. |
| PKG-04 | `ubuntu.sources` binds each stanza to `/usr/share/keyrings/ubuntu-archive-keyring.gpg` via `Signed-By`, isolating repository signing trust instead of using a global `apt-key` keyring. | **A, B** | Inspected `/etc/apt/sources.list.d/ubuntu.sources` (2026-12-15); Ubuntu Docs | Ubuntu 24.04.5 LTS | Verified. |

## Common Technical Misconceptions

1. **Using `apt` in scripts:** `man 8 apt` explicitly warns against relying on `apt` stability in scripts; use `apt-get` / `apt-cache`.
2. **Believing `.list` files no longer work in Ubuntu 24.04:** One-line `.list` files are still supported; DEB822 `.sources` is simply the new default.
3. **Running `apt upgrade` without `apt update`:** Uses stale local index metadata.
4. **Using `apt-key add`:** Deprecated because global trust lets a third-party key sign packages for any repository.

## Conflicting or Version-Sensitive Information

- **Ubuntu 22.04 vs. 24.04:** Older tutorials edit `/etc/apt/sources.list`; on Ubuntu 24.04.5, `/etc/apt/sources.list` is a comment pointing to `/etc/apt/sources.list.d/ubuntu.sources`.

## Topics Requiring Practical Experimentation

- Read-only inspection of `apt-cache policy bash`, `dpkg -L bash`, and `dpkg -S /bin/bash` (safe, non-mutating).
