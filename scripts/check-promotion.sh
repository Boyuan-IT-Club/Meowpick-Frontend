#!/usr/bin/env bash

set -euo pipefail
base=${1:?main SHA}
source_sha=${2:?feature SHA}
fail() { echo "::error::$*" >&2; exit 1; }
git merge-base --is-ancestor "$source_sha" origin/dev || fail "最新提交还没合入 dev，请先合入 dev 并验收"
# A branch cut from main only enters dev as a second parent, so it never contains dev's own
# mainline commits. Rejects dev itself and anything branched from it.
commits=$(git rev-list --first-parent origin/dev "^$base")
for commit in $commits; do
  if git merge-base --is-ancestor "$commit" "$source_sha"; then
    fail "分支包含 dev 主线提交 $commit，请从 main 重建功能分支"
  fi
done
