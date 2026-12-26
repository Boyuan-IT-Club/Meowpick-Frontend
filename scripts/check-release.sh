#!/usr/bin/env bash
set -euo pipefail
branch=${1:?release/vX.Y.Z}
source_sha=${2:?dev commit}
base=${3:?main commit}
fail() { echo "$*" >&2; exit 1; }

[[ "$branch" =~ ^release/v(0|[1-9][0-9]*)\.(0|[1-9][0-9]?)\.(0|[1-9][0-9]?)$ ]] || fail "发布分支须为 release/vX.Y.Z"
[[ "$source_sha" =~ ^[0-9a-f]{40}$ ]] || fail "需要完整提交 SHA"
git rev-list --first-parent refs/remotes/origin/dev | grep -Fx "$source_sha" >/dev/null || fail "该提交不在 dev 主线上"
git merge-base --is-ancestor "$base" "$source_sha" || fail "请先将 main 合回 dev，在新提交上重新验收"
version=$(git show "$source_sha:package.json" | node -p 'JSON.parse(require("fs").readFileSync(0)).version')
[[ "$branch" == "release/v$version" ]] || fail "分支版本与 package.json 不一致"
previous=$(git show "$base:package.json" | node -p 'JSON.parse(require("fs").readFileSync(0)).version')
node -e 'const code = v => v.split(".").reduce((n,x) => n*100+Number(x),0); if (!(code(process.argv[1]) > code(process.argv[2]))) process.exit(1)' "$version" "$previous" || fail "版本必须高于 main"
if [[ -n ${4:-} ]]; then
  git diff --quiet "$source_sha" "$4" -- || fail "合并结果与验收代码不同，请先在 dev 解决差异并重新验收"
fi
run=$(gh api "repos/{owner}/{repo}/actions/workflows/frontend-ci.yml/runs?branch=dev&event=push&head_sha=$source_sha" --jq '.workflow_runs[0] | select(.conclusion == "success") | .html_url')
[[ -n "$run" ]] || fail "未找到该提交通过的 dev 推送 CI"
echo "$run"
