#!/usr/bin/env bash

set -euo pipefail
base=${1:?main SHA}
source_sha=${2:?feature SHA}
tested=${3:?tested dev SHA}
fail() { echo "::error::$*" >&2; exit 1; }
for sha in "$base" "$source_sha" "$tested"; do
  [[ "$sha" =~ ^[a-f0-9]{40}$ ]] || fail "找不到有效的提交或成功测试记录"
done
git merge-base --is-ancestor "$base" "$source_sha" || fail "请先同步 main，再重新集成测试"
git merge-base --is-ancestor "$tested" origin/dev || fail "测试记录已不在 dev"
git merge-base --is-ancestor "$source_sha" "$tested" || fail "最新功能提交未进入已验证的 dev"
# A clean feature only enters dev as a second parent, so it never contains dev's own mainline
# commits. This covers integration merges and squashed features alike.
exclude=("^$base")
# The 5.0.5 commits were pushed to dev directly. Redundant once they reach main.
migration=f647e2ac224271b376b57617dfc4d76a7d1d122f
if git cat-file -e "$migration^{commit}" 2>/dev/null; then exclude+=("^$migration"); fi
while read -r commit; do
  if git merge-base --is-ancestor "$commit" "$source_sha"; then
    fail "功能分支包含 dev 主线提交 $commit，请从 main 重建分支，测试冲突在独立 integration 分支解决"
  fi
done < <(git rev-list --first-parent origin/dev "${exclude[@]}")
git diff --quiet "$source_sha" HEAD -- || fail "PR 合并结果与功能提交文件树不同"
