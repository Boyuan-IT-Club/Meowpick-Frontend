import { ensureSession } from "@/config/utils/http";

let initializing = false;

export async function Init() {
  if (initializing) return;
  initializing = true;
  uni.showLoading({ title: "初始化中" });
  try {
    await ensureSession(true);
  } catch {
    uni.hideLoading();
    uni.showToast({ title: "登录失败，请稍后重试", icon: "none" });
    return;
  } finally {
    initializing = false;
  }
  uni.hideLoading();
  uni.reLaunch({ url: "/pages/home/home" });
}

export async function resumeSession() {
  if (initializing) return;
  try {
    await ensureSession();
  } catch {
    uni.showToast({ title: "登录失败，请稍后重试", icon: "none" });
  }
}
