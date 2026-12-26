#!/usr/bin/env bash
set -euo pipefail
branch="release/${1:?用法: bash scripts/create-release.sh vX.Y.Z 已验收的dev提交号}"
commit=${2:?请指定已实测的 dev 提交号}
[[ "$commit" =~ ^[0-9a-f]{7,40}$ ]] || exit 1
git fetch origin dev main
sha=$(git rev-parse --verify "$commit^{commit}")
run=$(bash scripts/check-release.sh "$branch" "$sha" origin/main)
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
gh api --method POST "repos/$repo/git/refs" -f ref="refs/heads/$branch" -f sha="$sha" --silent
gh pr create --repo "$repo" --draft --base main --head "$branch" --title "发布小程序 $1" --body "候选提交 $sha

dev CI $run

- [ ] 核实微信开发者工具和真机验收结果
- [ ] 确认合并后从 main 重新构建并手动上传"
