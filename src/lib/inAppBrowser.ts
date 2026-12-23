const NAMED_APPS =
  /NAVER\(inapp|DaumApps|Instagram|FBAN|FBAV|Threads|Line\/|everytimeApp|BAND\/|twitter/i;
const ANDROID_WEBVIEW = /; wv\)/;
const IOS_DEVICE = /iPhone|iPad|iPod/;

export function isKakaoTalk(): boolean {
  return /KAKAOTALK/i.test(navigator.userAgent);
}

export function isAndroid(): boolean {
  return /Android/i.test(navigator.userAgent);
}

export function isInAppBrowser(): boolean {
  const { userAgent } = navigator;
  const isHomeScreenApp = window.matchMedia(
    "(display-mode: standalone)",
  ).matches;
  if (isKakaoTalk() || isHomeScreenApp) {
    return false;
  }
  const isIosWebview =
    IOS_DEVICE.test(userAgent) && !userAgent.includes("Safari/");
  return (
    isIosWebview ||
    ANDROID_WEBVIEW.test(userAgent) ||
    NAMED_APPS.test(userAgent)
  );
}

export function openFromKakaoTalk() {
  const url = encodeURIComponent(window.location.href);
  window.location.href = `kakaotalk://web/openExternal?url=${url}`;
}

export function openInChrome() {
  const { host, pathname } = window.location;
  window.location.href = `intent://${host}${pathname}#Intent;scheme=https;package=com.android.chrome;end`;
}
