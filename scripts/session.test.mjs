// node --test scripts/session.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

async function setup() {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { default as api } from "./src/config/utils/http";
        export { default as useStore } from "./src/config/store/Token";
        export { Init, resumeSession } from "./src/utils/init";
      `,
      resolveDir: process.cwd()
    },
    bundle: true, write: false, platform: "node", format: "cjs",
    define: { "import.meta.env.VITE_SERVER_HOST_PORT": '"https://example.invalid"',
              "import.meta.env.VITE_TOKEN_NAME": '"Authorization"' }
  });
  const calls = [];
  const uni = {
    login: ({ success }) => success({ code: "wx-code" }),
    getStorageSync: () => "pro",
    showLoading() {}, hideLoading() {}, showToast() {},
    reLaunch() { calls.push("navigate"); },
    request(req) {
      if (req.url.endsWith("/auth/sign_in")) {
        calls.push("login");
        assert.equal(req.header.Authorization, undefined);
        req.success({ statusCode: 200, data: { code: 0, data: {
          accessToken: "new", userId: "id", expiresIn: 3600
        } } });
      } else {
        calls.push(req.header.Authorization);
        uni.reply(req);
      }
    },
    reply(req) { req.success({ statusCode: 200, data: { code: 0 } }); }
  };
  const module = { exports: {} };
  const defineStore = (_, options) => {
    const store = Object.assign(options.state(), options.actions);
    return () => store;
  };
  new Function("module", "uni", "defineStore", "require", outputFiles[0].text)(
    module, uni, defineStore, (await import("node:module")).createRequire(import.meta.url)
  );
  const { api, useStore, Init, resumeSession } = module.exports;
  const profile = () => api.UserController.userProfileList();
  return { store: useStore(), uni, calls, profile, Init, resumeSession };
}

test("冷启动、回前台和请求共享登录，临期静默续期不跳页", async () => {
  const { store, calls, profile, Init, resumeSession } = await setup();
  await Promise.all([Init(), resumeSession(), profile()]);
  assert.deepEqual(calls, ["login", "navigate", "Bearer new"]);
  assert.equal(store.userId, "id");
  await resumeSession();
  store.store("old", 30);
  await Promise.all([resumeSession(), profile(), profile()]);
  assert.deepEqual(calls.slice(3), ["login", "Bearer new", "Bearer new"]);
});

test("并发未登录与迟到的 401 只刷新一次", async () => {
  const { store, calls, profile, uni } = await setup();
  store.store("old", 3600);
  let late;
  uni.reply = req => {
    if (req.header.Authorization === "Bearer new") {
      req.success({ statusCode: 200, data: { code: 0 } });
    } else if (!late) {
      late = req;
    } else {
      req.success({ statusCode: 200, data: { code: 100000001 } });
    }
  };
  const first = profile();
  await Promise.all([profile(), profile()]);
  late.success({ statusCode: 401 });
  await first;
  assert.deepEqual(calls, ["Bearer old", "Bearer old", "Bearer old", "login",
    "Bearer new", "Bearer new", "Bearer new"]);
});

test("持续 401 最多重试一次，普通业务错误不触发登录", async () => {
  const { store, calls, profile, uni } = await setup();
  store.store("old", 3600);
  uni.reply = req => req.success({ statusCode: 401 });
  await assert.rejects(profile(), /登录已失效/);
  uni.reply = req => req.success({ statusCode: 200, data: { code: 123 } });
  assert.equal((await profile()).data.code, 123);
  assert.deepEqual(calls, ["Bearer old", "login", "Bearer new", "Bearer new"]);
});

test("登录接口失败不会递归，下次请求可重新登录", async () => {
  const { calls, profile, uni } = await setup();
  const original = uni.request;
  uni.request = req => req.success({ statusCode: 401 });
  await assert.rejects(profile(), /登录已失效/);
  uni.request = original;
  await profile();
  assert.deepEqual(calls, ["login", "Bearer new"]);
});

test("微信只收到支持的 responseType", async () => {
  const { profile, uni } = await setup();
  let sent;
  uni.reply = req => {
    sent = req.responseType;
    req.success({ statusCode: 200, data: { code: 0 } });
  };
  await profile();
  assert.equal(sent, "text");
});
