import type { ReactNode } from 'react'
import Link from 'next/link'
import { ledgerDate, type LedgerEntry } from '@/lib/ledger'

/*
 * 휴대폰에서는 표의 칸을 격자로 다시 놓는다. 그러면 브라우저가 표로 읽어 주지 않아
 * role 을 적어 둔다.
 */

/** 장부 표. 머리줄 이름을 바꾸면 글이 아닌 것도 적을 수 있다 */
export function LedgerTable({
  label,
  columns = ['날짜', '내용', '쓴 것', '남은 것'],
  wideFirst = false,
  children,
  ...props
}: {
  label: string
  columns?: [string, string, string, string]
  /** 첫 칸을 넓힌다. 연도까지 적은 날짜처럼 긴 말이 들어갈 때 쓴다 */
  wideFirst?: boolean
  children: ReactNode
  'data-testid'?: string
}) {
  return (
    <table
      {...props}
      role="table"
      aria-label={label}
      className={wideFirst ? 'ledger ledger-wide-first' : 'ledger'}
    >
      <thead role="rowgroup">
        <tr role="row">
          {columns.map(name => (
            <th key={name} role="columnheader" scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      {children}
    </table>
  )
}

function LedgerRow({
  entry,
  lead = false,
  dated = false,
}: {
  entry: LedgerEntry
  lead?: boolean
  dated?: boolean
}) {
  const { slug, title, date, category, spent, left } = entry
  const { year, day } = ledgerDate(date)

  return (
    <tr
      role="row"
      className={lead ? 'lead' : undefined}
      data-testid="post-item"
    >
      <td role="cell">
        <time dateTime={date} data-testid="post-date">
          {dated && year && `${year}. `}
          <span className="whitespace-nowrap">{day}</span>
        </time>
      </td>
      <td role="cell">
        {/* 줄이 수십 개라 보이는 족족 미리 받으면 첫 화면보다 무거워진다 */}
        <Link href={`/posts/${slug}`} prefetch={false} className="title">
          {title}
        </Link>
        {!lead && <span className="category">{category}</span>}
      </td>
      <td role="cell" className="spent" data-testid="post-spent">
        {spent && (
          <>
            <span className="column-name">쓴 것</span>
            {spent}
          </>
        )}
      </td>
      <td role="cell" className="left" data-testid="post-left">
        {left && (
          <>
            <span className="column-name">남은 것</span>
            {left}
          </>
        )}
      </td>
    </tr>
  )
}

export function LedgerRows({
  entries,
  lead = false,
  dated = false,
}: {
  entries: LedgerEntry[]
  /** 첫 줄을 크게 쓴다 */
  lead?: boolean
  dated?: boolean
}) {
  return entries.map((entry, index) => (
    <LedgerRow
      key={entry.slug}
      entry={entry}
      lead={lead && index === 0}
      dated={dated}
    />
  ))
}

/** 여러 해가 섞인 글 목록. 태그·찾기·관련 글에 쓴다 */
export function PostLedger({
  entries,
  label,
}: {
  entries: LedgerEntry[]
  label: string
}) {
  return (
    <LedgerTable label={label} wideFirst data-testid="post-list">
      <tbody role="rowgroup">
        <LedgerRows entries={entries} dated />
      </tbody>
    </LedgerTable>
  )
}
