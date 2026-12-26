# Meowpick 微信小程序

## 选择性合并

默认分支是 `dev`。从最新 `origin/main` 建立独立功能分支，先向 `dev` 提 PR，验收通过后从同一功能分支向 `main` 提 PR。测试环境可以保留未上线的功能。禁止整条 dev 合入 main、把 dev 合回功能分支或创建发布分支。版本使用 Git 标签记录。

```sh
git fetch origin dev main
git switch -c feat/example --no-track origin/main
# 完成开发、检查并提交
git push -u origin HEAD
gh pr create --base dev
```

- 合入 dev 选择 **Create a merge commit**，保留功能提交。不要 squash、rebase 或提前删除源分支。
- 遇到冲突或 GitHub 要求更新测试分支时，不要在功能分支上点 Update branch。另从最新 dev 建立 `integration/example`，合入功能分支并在此处理冲突，通过 PR 合入 dev。这个临时分支只能用于测试。
- 测试通过后回到原始功能分支，执行 `gh pr create --base main`，写明验收提交、测试环境、操作和结果。若 main 已前进，先将最新 main 合入功能分支，重新走 dev 集成和测试。追加修改也必须重新测试。
- main 检查会核对同仓分支、最新 main、功能提交在最近成功的 dev 运行中的可达性、是否包含 dev 集成合并提交，以及 PR 合并文件树。CI 不能代替人工验收，尤其要单独验证去掉其他实验功能后的行为。合并 main 时也选择 **Create a merge commit**，保留历史。

## 微信验收和手动发布

在 Node 22 下运行 `npm ci --legacy-peer-deps`、`npm run api`。本地 .env.local 配置 VITE_SERVER_HOST_PORT 和 VITE_TOKEN_NAME=Authorization。测试环境地址按实际部署填写。执行 `npm run dev:mp-weixin`，微信开发者工具导入 `dist/dev/mp-weixin`。

版本更新在功能分支完成，修改 package.json 后运行 `node scripts/version.mjs --sync`。main PR 通过 CI 和来源检查后使用原功能分支的独立构建复测。合并后从干净的最新 main 使用生产接口配置重新安装依赖、生成客户端，运行 `npm run build:mp-weixin`、`npm run type-check:app` 和 `node --test scripts/session.test.mjs`。导入 `dist/build/mp-weixin` 复测并手动上传微信。按实际上传的 main 提交记录版本标签，例如 `v5.0.5`。合并和打标签都不会自动上传。
