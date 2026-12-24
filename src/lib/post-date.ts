/**
 * 머리말의 `2026-03-16 10:00:00 +0900` 을 `2026-03-16T10:00:00+09:00` 으로 바꾼다.
 * 사파리는 앞의 꼴을 Invalid Date 로 읽는다. 다른 꼴은 그대로 돌려준다.
 */
export function normalizePostDate(date: string): string {
  return date.replace(
    /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2}):?(\d{2})$/,
    '$1T$2$3:$4'
  )
}
