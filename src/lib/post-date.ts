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

/**
 * 머리말에 적힌 연·월·일을 UTC 자정으로 돌려준다. 날짜로 읽을 수 없으면 null.
 * 화면에 낼 때는 UTC 로 꺼낸다. 읽는 사람의 시간대로 꺼내면 하루가 밀리고, 서버가 그려
 * 둔 날짜와 달라져 React 가 화면을 다시 그린다.
 */
export function postCalendarDate(date: string): Date | null {
  const day = new Date(date.slice(0, 10))
  return Number.isNaN(day.getTime()) ? null : day
}
