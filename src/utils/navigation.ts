const PAGE_ANIMATION_DURATION = 180;
const NAVIGATION_GUARD_DURATION = 260;

let navigationLockedUntil = 0;

type NavigationOptions = {
  url: string;
  [key: string]: any;
};

function normalizeOptions(options: string | NavigationOptions): NavigationOptions {
  return typeof options === 'string' ? { url: options } : options;
}

function acquireNavigationLock(): boolean {
  const now = Date.now();
  if (now < navigationLockedUntil) return false;
  navigationLockedUntil = now + NAVIGATION_GUARD_DURATION;
  return true;
}

function currentRoute(): string {
  const pages = getCurrentPages();
  const route = pages[pages.length - 1]?.route || '';
  return route.startsWith('/') ? route : `/${route}`;
}

/** 普通页面统一使用短促淡入动画，并拦截连续点击造成的重复入栈。 */
export function navigateToPage(options: string | NavigationOptions): boolean {
  if (!acquireNavigationLock()) return false;
  const normalized = normalizeOptions(options);
  uni.navigateTo({
    ...normalized,
    animationType: 'fade-in',
    animationDuration: PAGE_ANIMATION_DURATION
  } as any);
  return true;
}

/** 返回动画与进入动画保持一致，减少平台默认动画混用。 */
export function navigateBackPage(options: Record<string, any> = {}): boolean {
  if (!acquireNavigationLock()) return false;
  uni.navigateBack({
    delta: 1,
    ...options,
    animationType: 'fade-out',
    animationDuration: PAGE_ANIMATION_DURATION
  } as any);
  return true;
}

/** Tab 页面只使用 switchTab；重复点击当前 Tab 时不触发页面生命周期。 */
export function switchTabPage(options: string | NavigationOptions): boolean {
  const normalized = normalizeOptions(options);
  const targetRoute = normalized.url.split('?')[0];
  if (currentRoute() === targetRoute) return false;
  if (!acquireNavigationLock()) return false;
  uni.switchTab(normalized as any);
  return true;
}

export const navigationMotion = {
  duration: PAGE_ANIMATION_DURATION
};
