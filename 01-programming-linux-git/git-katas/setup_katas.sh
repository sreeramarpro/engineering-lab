#!/usr/bin/env bash
set -euo pipefail

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/sandbox"
rm -rf "$BASE_DIR"
mkdir -p "$BASE_DIR"

init_repo() {
  local dir="$1"
  mkdir -p "$dir"
  git -C "$dir" init -b main >/dev/null
  git -C "$dir" config user.name "Learner"
  git -C "$dir" config user.email "learner@example.local"
}

# --- Kata 1: Merge Conflict ---
K1="$BASE_DIR/kata-conflict"
init_repo "$K1"
printf "APP_PORT=3000\n" > "$K1/config.env"
git -C "$K1" add config.env
git -C "$K1" commit -m "chore: initial config" >/dev/null
git -C "$K1" checkout -b feature/port-change >/dev/null
printf "APP_PORT=8080\n" > "$K1/config.env"
git -C "$K1" commit -am "feat: switch port to 8080" >/dev/null
git -C "$K1" checkout main >/dev/null
printf "APP_PORT=5000\nLOG_LEVEL=info\n" > "$K1/config.env"
git -C "$K1" commit -am "chore: set port 5000 and log level" >/dev/null

# --- Kata 2: Interactive Rebase ---
K2="$BASE_DIR/kata-rebase"
init_repo "$K2"
printf "print('hello')\n" > "$K2/server.py"
git -C "$K2" add server.py && git -C "$K2" commit -m "chore: init server" >/dev/null
printf "def health(): return 'ok'\n" >> "$K2/server.py"
git -C "$K2" commit -am "wip" >/dev/null
printf "# healthcheck comment\n" >> "$K2/server.py"
git -C "$K2" commit -am "fix typo" >/dev/null
printf "print(health())\n" >> "$K2/server.py"
git -C "$K2" commit -am "oops forgot call" >/dev/null
printf "# done\n" >> "$K2/server.py"
git -C "$K2" commit -am "more cleanup" >/dev/null

# --- Kata 3: Git Bisect ---
K3="$BASE_DIR/kata-bisect"
init_repo "$K3"
cat <<'EOF' > "$K3/app.py"
def add(a: int, b: int) -> int:
    return a + b

assert add(2, 3) == 5
EOF
git -C "$K3" add app.py && git -C "$K3" commit -m "feat: initial working add" >/dev/null
for i in 1 2 3; do
  echo "# change $i" >> "$K3/app.py"
  git -C "$K3" commit -am "chore: unrelated change $i" >/dev/null
done
cat <<'EOF' > "$K3/app.py"
def add(a: int, b: int) -> int:
    return a - b  # regression!

assert add(2, 3) == 5
EOF
git -C "$K3" commit -am "refactor: optimize add" >/dev/null
for i in 4 5 6; do
  echo "# change $i" >> "$K3/app.py"
  git -C "$K3" commit -am "docs: update note $i" >/dev/null
done

# --- Kata 4: Git Reflog ---
K4="$BASE_DIR/kata-reflog"
init_repo "$K4"
echo "base" > "$K4/notes.txt"
git -C "$K4" add notes.txt && git -C "$K4" commit -m "chore: base" >/dev/null
echo "critical logic" > "$K4/important_feature.txt"
git -C "$K4" add important_feature.txt && git -C "$K4" commit -m "feat: important feature" >/dev/null
echo "more work" >> "$K4/important_feature.txt"
git -C "$K4" commit -am "feat: polish important feature" >/dev/null

echo "Created 4 Git kata sandboxes in: $BASE_DIR"
