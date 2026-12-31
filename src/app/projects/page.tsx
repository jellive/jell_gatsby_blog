import type { Metadata } from 'next'
import { LedgerTable } from '@/components/Ledger'
import {
  categoryLabel,
  type Project,
  projects,
  statusLabel,
} from '@/lib/projects'
import { siteConfig } from '@/lib/config'
import { pageAlternates } from '@/lib/page-alternates'

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Jell이 만들고 있는 프로젝트들을 소개합니다.',
  alternates: pageAlternates(`${siteConfig.siteUrl}/projects`),
  openGraph: {
    title: `Projects | ${siteConfig.title}`,
    description: 'Jell이 만들고 있는 프로젝트들을 소개합니다.',
    url: `${siteConfig.siteUrl}/projects`,
    siteName: siteConfig.title,
    locale: 'ko_KR',
    type: 'website',
  },
}

const SECTIONS: { title: string; statuses: Project['status'][] }[] = [
  { title: '운영 중 / 개발 중', statuses: ['active', 'wip'] },
  { title: '아카이브', statuses: ['archived'] },
]

export default function ProjectsPage() {
  return (
    <div className="sheet">
      <header className="sheet-head">
        <h1>만든 것</h1>
        <p>
          직접 만들고 있는 것들. 모바일, 웹, 데스크탑 다 해봄. 화면과 자세한
          소개는{' '}
          <a
            href="https://app.jell.kr"
            className="text-pen underline underline-offset-4"
          >
            app.jell.kr
          </a>{' '}
          에 있습니다.
        </p>
      </header>
      <LedgerTable
        label="만든 것"
        columns={['갈래', '내용', '쓴 것', '지금']}
        wideFirst
      >
        {SECTIONS.map(({ title, statuses }) => {
          const listed = projects.filter(p => statuses.includes(p.status))
          if (listed.length === 0) return null
          return (
            <tbody key={title} role="rowgroup">
              {listed.map(project => (
                <ProjectRow key={project.name} project={project} />
              ))}
              <tr role="row" className="total">
                <td role="cell" />
                <td role="cell">
                  {title} {listed.length}개
                </td>
                <td role="cell" />
                <td role="cell" />
              </tr>
            </tbody>
          )
        })}
      </LedgerTable>
    </div>
  )
}

function ProjectRow({ project }: { project: Project }) {
  const { name, description, tech, url, github, status, category } = project
  const links = [
    { href: url, label: '사이트 방문' },
    { href: github, label: 'GitHub' },
  ]

  return (
    <tr role="row" data-testid="project-item">
      <td role="cell">{categoryLabel[category]}</td>
      <td role="cell">
        <h2 className="font-extrabold">{name}</h2>
        <p>{description}</p>
        {links.map(
          ({ href, label }) =>
            href && (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name} ${label}`}
                className="text-pen max-book:min-h-11 mr-4 inline-flex min-w-11 items-center underline underline-offset-4 hover:decoration-2"
              >
                {label}
              </a>
            )
        )}
      </td>
      <td role="cell" className="spent">
        <span className="column-name">쓴 것</span>
        {tech.join(', ')}
      </td>
      <td role="cell" className="left">
        <span className="column-name">지금</span>
        {statusLabel[status]}
      </td>
    </tr>
  )
}
