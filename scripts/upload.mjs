import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { version } from "./version.mjs";

async function upload() {
  const key = process.env.UPLOAD_KEY?.trim();
  delete process.env.UPLOAD_KEY;
  if (!key) throw new Error("缺少微信小程序上传密钥 UPLOAD_KEY");
  const { default: ci } = await import("miniprogram-ci");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meowpick-upload-"));
  const privateKeyPath = path.join(dir, "upload.key");
  try {
    fs.writeFileSync(privateKeyPath, key + "\n", { mode: 0o600 });
    const project = new ci.Project({
      appid: "wxdffc445bde3313aa",
      type: "miniProgram",
      projectPath: "dist/build/mp-weixin",
      privateKeyPath
    });
    await ci.upload({ project, version, setting: { es7: true } });
    console.log("微信开发版上传成功", version);
  } finally {
    fs.rmSync(privateKeyPath, { force: true });
    fs.rmdirSync(dir);
  }
}

upload().catch(error => {
  console.error("微信上传失败", error.message);
  process.exitCode = 1;
});
