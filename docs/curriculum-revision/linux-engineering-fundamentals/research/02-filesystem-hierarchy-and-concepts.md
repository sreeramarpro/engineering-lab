# 02 — Linux Filesystem Hierarchy and Filesystem Concepts

## Essential Concepts

- **Filesystem Hierarchy Standard (FHS 3.0) & `hier(7)`:** Standardized directory roles (`/`, `/bin`, `/boot`, `/dev`, `/etc`, `/home`, `/lib`, `/media`, `/mnt`, `/opt`, `/root`, `/run`, `/sbin`, `/srv`, `/tmp`, `/usr`, `/var`).
- **Inodes, Directory Entries, and Links (`inode(7)`):** Conceptually, a Linux filesystem separates a **directory entry** (mapping a filename to an inode number) from the **inode** itself (which stores per-file metadata—file type, mode/permissions, UID/GID, timestamps, link count, size—and references the file's underlying data). How data storage is represented (e.g., extents, block trees, in-memory pages, or protocol handles) is filesystem-specific rather than universal. Hard links are multiple directory entries pointing to the same inode; symbolic links are distinct inodes storing a target path string.
- **File Descriptors, Open File Descriptions, and Filesystem Objects:** A **file descriptor** is a per-process integer handle (0, 1, 2, ...) referencing a kernel **open file description** (the open file table entry tracking current file offset, access mode/status flags, and a reference to the underlying inode). Because open file descriptions hold references to the inode independently of directory entries, unlinking a file removes a directory entry without reclaiming an open inode until its last open file description is closed.
- **Virtual File System (VFS) & Mounting (`mount(8)`):** Single unified directory tree attaching block devices (`ext4`), pseudo-filesystems (`proc`, `sysfs`, `tmpfs`, `cgroup2`), overlay mounts, and network/9P mounts (`drvfs`).
- **ext4 Implementation (`ext4(5)`):** Linux journaling filesystem using **extents** (by default on modern `ext4`) and `data=ordered` journaling on the observed WSL2 `/` mount. Extent-based allocation and journaling modes are `ext4`-specific implementation details, not universal across `tmpfs`, `xfs`, `btrfs`, or `9p`.

## Authoritative Sources & Versions

- Filesystem Hierarchy Standard (FHS) 3.0 (`refspecs.linuxfoundation.org`): https://refspecs.linuxfoundation.org/FHS_3.0/fhs-3.0.html
- `hier(7)` — Linux man-pages (`man7.org`): https://www.man7.org/linux/man-pages/man7/hier.7.html
- `inode(7)` — Linux man-pages (`man7.org`): https://www.man7.org/linux/man-pages/man7/inode.7.html
- `mount(8)` — Linux man-pages (`man7.org`): https://www.man7.org/linux/man-pages/man8/mount.8.html
- `ext4(5)` — Linux man-pages (`man7.org`): https://www.man7.org/linux/man-pages/man5/ext4.5.html

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| Hierarchical tree, hard links, symlinks, `stat` metadata | Conceptual / POSIX.1-2024 | Core UNIX filesystem abstraction |
| FHS 3.0 directory layout (`/etc`, `/var`, `/usr`, `/opt`) | Linux / FHS convention | macOS/BSD differ in layout |
| `/usr`-merge (`/bin -> usr/bin`, `/sbin -> usr/sbin`, `/lib -> usr/lib`, `/lib64 -> usr/lib64`) | Distribution convention (Ubuntu 24.04) | Diverges from literal unmerged FHS 3.0 |
| `ext4` extents, journaling (`data=ordered`), `ext4.vhdx` | Filesystem-specific / Linux | `tmpfs`, `xfs`, `btrfs`, and `9p` behave differently |
| `/mnt/c` `9p` (`drvfs`) & `overlay` mounts for WSLg | WSL2-specific | Observed via `findmnt` on 2026-12-15 |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| FS-01 | FHS 3.0 defines the standard directory hierarchy for Linux filesystems (`/`, `/bin`, `/etc`, `/usr`, `/var`, etc.). | **A** | FHS 3.0 Specification (`fhs-3.0.html`) | FHS 3.0 (2015) | Verified; modern distros apply `/usr`-merge. |
| FS-02 | An inode stores metadata (type, permissions, ownership, timestamps, link count, data locations) distinct from the filename; hard links share the same inode number while symlinks have their own inode. | **A, B** | `inode(7)`; local `/tmp` test (`stat -c '%n inode=%i links=%h'`: `orig` & `hard` shared `inode=46455 links=2`; `sym` had `inode=46456 links=1`; after `rm orig`, `hard` remained readable with `links=1` while `sym` dangled) (2026-12-15) | Linux / `tmpfs` on Ubuntu 24.04.5 | Verified. Note: hard links cannot cross filesystem boundaries. |
| FS-03 | `mount(8)` attaches filesystems into the unified VFS tree; Ubuntu 24.04 WSL2 mounts `/` as `ext4` (`/dev/sdd`), `/tmp` on `/`, `/run` as `tmpfs`, `/sys/fs/cgroup` as `cgroup2`, and `/mnt/c` as `9p` (`drvfs`). | **A, B, F** | `mount(8)`; `findmnt -rn -o TARGET,SOURCE,FSTYPE,OPTIONS` (2026-12-15) | Ubuntu 24.04.5 WSL2 | Verified locally. Mount layout is WSL2-specific. |
| FS-04 | `ext4(5)` supports journaling and extents; `/` on WSL2 is mounted `ext4` with `rw,relatime,discard,errors=remount-ro,data=ordered`. | **A, B, F** | `ext4(5)`; `findmnt` output for `/` (2026-12-15) | WSL2 `Ubuntu-24.04` | Verified. Specific to `ext4`, not universal across Linux filesystems. |
| FS-05 | Ubuntu 24.04.5 implements `/usr`-merge: `/bin -> usr/bin`, `/lib -> usr/lib`, `/lib64 -> usr/lib64`, `/sbin -> usr/sbin`. | **B, F** | `ls -ld /bin /sbin /lib /lib64` (2026-12-15) | Ubuntu 24.04.5 LTS | Locally observed. Diverges from literal unmerged FHS 3.0. |

## Common Technical Misconceptions

1. **Believing filenames and permissions live "inside the file" or that a filename *is* the file:** Filenames live in directory entries pointing to an inode; `rm` unlinks a directory entry and decrements the link count.
2. **Confusing "unlinking" with immediate space reclamation:** An unlinked file with open file descriptors continues occupying space until the last open FD is closed.
3. **Treating `ext4` behavior as universal Linux behavior:** Features like `data=ordered` journaling or inode-table preallocation are `ext4`-specific, not guarantees of `tmpfs`, `btrfs`, `xfs`, or `9p`.

## Conflicting or Version-Sensitive Information

- **FHS 3.0 vs. `/usr`-merge:** FHS 3.0 separates `/bin` and `/usr/bin`, whereas Ubuntu 24.04 symlinks `/bin -> usr/bin`. Both must be taught explicitly so learners reconcile standards with real systems.

## Topics Requiring Practical Experimentation

- Demonstrate deleted-but-open file descriptor retention (e.g., holding an unlinked file open in a background process and inspecting `/proc/<pid>/fd`) in a disposable `/tmp` directory.
