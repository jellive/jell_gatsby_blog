export type Theme = 'light' | 'dark' | 'system'

export const THEME_KEY = 'theme'

export const isTheme = (value: unknown): value is Theme =>
  value === 'light' || value === 'dark' || value === 'system'

/** `<html>` 에 light·dark 중 하나를 붙인다 */
export function applyTheme(theme: Theme) {
  const dark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.classList.toggle('light', !dark)
}

/**
 * 화면을 그리기 전에 `<head>` 에서 도는 스크립트. 이게 없으면 어두운 화면을 고른 사람에게
 * 흰 종이가 한 번 번쩍인다.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}')}catch(e){}
var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);
document.documentElement.classList.add(d?'dark':'light')})()`
