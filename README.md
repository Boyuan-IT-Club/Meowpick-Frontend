# Meowpick 微信小程序

## 日常开发

从最新的 `origin/dev` 创建功能或修复分支，所有日常 PR（含工作流和文档）都合入 `dev`。CI 通过并解决讨论后可自行合并。正式 PR 会触发 Codex 审核。

```sh
git fetch origin dev
git switch -c feat/example --no-track origin/dev
npm ci --legacy-peer-deps
npm run api
npm run dev:mp-weixin
```

使用 Node 22。在本地 `.env.local` 配置 `VITE_SERVER_HOST_PORT` 和 `VITE_TOKEN_NAME=Authorization`，接口地址按测试环境选择。微信开发者工具导入 `dist/dev/mp-weixin`。构建生成自动导入声明后，运行 `npm run type-check:app` 和 `node --test scripts/session.test.mjs`。

## 发布到微信

1. 在工作分支更新 package.json 版本，运行 `node scripts/version.mjs --sync`，随 PR 合入 dev。
2. 确认 dev 推送 CI 通过。在干净工作区按该提交实测登录恢复、搜索、评论和本次改动，记录提交号和验收结果。不要把本地未提交修改算入验收。
3. 使用 GitHub CLI 登录，运行 `bash scripts/create-release.sh v5.0.5 abc1234`（替换示例版本和提交号）。脚本不会切换工作区，会创建指向该提交的发布分支及草稿 PR。发布分支已存在时不得覆盖或追加提交。若仅 PR 创建失败，核对远端 SHA 后用原分支补建。
4. 仅允许 `release/vX.Y.Z → main`。在 PR 中补充实测记录并转为正式审核。合并结果必须与选定的 dev 提交文件树一致。需要修复时回到开发流程，重新验收。合并时选 **Create a merge commit**，保留来源记录。
5. 合并后从最新 `origin/main` 创建干净工作区，使用与 CI 一致的 Node 22、`npm ci --legacy-peer-deps` 和 `npm run api`。设置生产接口地址（见 `.github/actions/check-mini/action.yml`），执行 `node scripts/version.mjs` 和 `npm run build:mp-weixin`。微信开发者工具导入 `dist/build/mp-weixin`，核对版本并复测后手动上传、提交审核和发布。合并不会自动上传。

## 发布后同步

两个分支都要求 PR 包含目标分支的最新提交。每次发布合并后，从最新 dev 创建同步分支，执行 `git merge origin/main`，向 dev 提 PR 并选择 **Create a merge commit**，保留 main 的祖先关系。若发布后没有其他开发变动，也可以直接提交 main → dev 的同步 PR 并使用同样的合并方式。不要在发布分支上点 Update branch，若 main 有更新，先同步回 dev 再重新验收。
