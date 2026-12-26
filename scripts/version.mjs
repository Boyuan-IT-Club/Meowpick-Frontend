import fs from "node:fs";

const read = path => JSON.parse(fs.readFileSync(path, "utf8"));
export const { version } = read("package.json");
if (!/^\d+\.\d{1,2}\.\d{1,2}$/.test(version)) {
  throw new Error("Expected major.minor.patch with minor and patch below 100");
}
const [major, minor, patch] = version.split(".").map(Number);
const versionCode = String(major * 10000 + minor * 100 + patch);
export const versionTag = "v" + version;

const manifest = read("src/manifest.json");
const lock = read("package-lock.json");
if (process.argv[2] === "--sync") {
  manifest.versionName = lock.version = lock.packages[""].version = version;
  manifest.versionCode = versionCode;
  fs.writeFileSync("src/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
  fs.writeFileSync("package-lock.json", JSON.stringify(lock, null, 2) + "\n");
} else {
  if (manifest.versionName !== version || manifest.versionCode !== versionCode ||
      lock.version !== version || lock.packages[""].version !== version) {
    throw new Error("Version mismatch. Run node scripts/version.mjs --sync");
  }
  if (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME !== versionTag) {
    throw new Error("Git tag must match " + versionTag);
  }
}
