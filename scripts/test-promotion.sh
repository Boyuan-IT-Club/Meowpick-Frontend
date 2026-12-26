#!/usr/bin/env bash
set -euo pipefail
check="$PWD/scripts/check-promotion.sh"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
git init -q -b main
git config user.email test@example.org
git config user.name Test
commit() { echo "$1" > "$1"; git add "$1"; git commit -qm "$1"; }
set_dev() { git update-ref refs/remotes/origin/dev dev; }
reject() {
  if bash "$check" "$@" > output 2>&1; then
    echo "Unexpected promotion: $*" >&2
    exit 1
  fi
  grep -q "dev 主线提交" output
}
commit base
base=$(git rev-parse HEAD)
git checkout -qb feat/a
commit A
git checkout -qb dev main
commit squashed-experiment
set_dev
# Accepted before and after the feature is integrated into dev.
bash "$check" "$base" feat/a
git merge --no-ff -qm integrate feat/a
set_dev
bash "$check" "$base" feat/a
# Rejected: dev itself, and a branch cut from a squashed or merged dev commit.
reject "$base" dev
git checkout -qb feat/from-squash dev~1
commit C
reject "$base" feat/from-squash
git checkout -qb feat/from-merge dev
commit D
reject "$base" feat/from-merge
# An unreadable history must fail closed.
if bash "$check" "$(printf '0%.0s' {1..40})" feat/a > output 2>&1; then exit 1; fi
