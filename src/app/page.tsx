import { getAllPosts } from '@/lib/markdown'
import { groupByYear, toLedgerEntry } from '@/lib/ledger'
import { LedgerRows, LedgerTable } from '@/components/Ledger'
import StructuredData from '@/components/StructuredData'

export default async function Home() {
  const posts = await getAllPosts()
  const years = groupByYear(posts.map(toLedgerEntry))

  return (
    <>
      <StructuredData type="blog" />
      <nav className="tabs" aria-label="연도 색인">
        {years.map(({ year }) => (
          <a key={year} href={`#y${year}`}>
            {year}
          </a>
        ))}
      </nav>
      <div className="sheet">
        <LedgerTable label="지금까지 쓴 글" data-testid="post-list">
          {years.map(({ year, entries }, index) => (
            <tbody key={year} id={`y${year}`} role="rowgroup">
              <LedgerRows entries={entries} lead={index === 0} />
              <tr role="row" className="total">
                <td role="cell">{year}</td>
                <td role="cell">
                  {year}년에 쓴 글 {entries.length}편
                </td>
                <td role="cell" />
                <td role="cell" />
              </tr>
            </tbody>
          ))}
        </LedgerTable>
      </div>
    </>
  )
}
