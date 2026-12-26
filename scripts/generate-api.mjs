import { execFileSync } from "node:child_process";
import { loadEnv } from "vite";

// 与应用构建共用 VITE_SERVER_HOST_PORT：本地读 .env.local，CI 读环境变量（优先）。
const { VITE_SERVER_HOST_PORT } = loadEnv("development", process.cwd());
if (!VITE_SERVER_HOST_PORT) {
  console.error("缺少 VITE_SERVER_HOST_PORT：本地请写入 .env.local，CI 请设置 Secret API_BASE_URL");
  process.exit(1);
}

execFileSync(
  "npx",
  [
    "swagger-typescript-api",
    "-p", `${VITE_SERVER_HOST_PORT.replace(/\/+$/, "")}/openapi.json`,
    "-o", "./src/api",
    "--modular",
    "--templates", "./templates/modular",
    "--axios",
    "--enum-names-as-values",
    "--module-name-first-tag",
    "--single-http-client",
  ],
  { stdio: "inherit", shell: process.platform === "win32" },
);
