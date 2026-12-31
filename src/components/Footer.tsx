import { siteConfig } from '@/lib/config'

const LINK =
  'inline-flex min-h-11 min-w-11 items-center underline underline-offset-[6px] hover:decoration-2'

/** 장부의 뒤표지. 누가 쓴 장부인지 적는다 */
export default function Footer() {
  const { name, comment, company, location, email, website, siteUrl } =
    siteConfig

  const facts = [
    { label: '일하는 곳', value: company },
    { label: '사는 곳', value: location },
    { label: '메일', value: email, href: `mailto:${email}` },
    { label: '주소', value: website, href: website },
  ].filter(fact => fact.value)

  const links = [
    { label: 'RSS', href: `${siteUrl}/rss`, name: 'RSS 피드 구독' },
    { label: 'GitHub', href: siteConfig.github, name: 'GitHub 프로필' },
    { label: 'LinkedIn', href: siteConfig.linkedin, name: 'LinkedIn 프로필' },
    { label: 'Facebook', href: siteConfig.facebook, name: 'Facebook 프로필' },
    {
      label: 'Instagram',
      href: siteConfig.instagram,
      name: 'Instagram 프로필',
    },
  ].filter(link => link.href)

  return (
    <footer className="text-cloth-ink book:grid-cols-[1fr_auto_auto] book:gap-x-14 mx-1.5 mt-[62px] grid gap-y-5">
      <div>
        <h2 className="font-title text-2xl font-bold">{name}</h2>
        <p className="text-cloth-soft">{comment}</p>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4">
        {facts.map(({ label, value, href }) => (
          <div key={label} className="contents">
            <dt className="text-cloth-soft self-center text-[15px]">{label}</dt>
            <dd className="flex min-h-11 items-center">
              {href ? (
                <a href={href} className={LINK}>
                  {value}
                </a>
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
      </dl>

      <ul className="book:block flex flex-wrap gap-x-5">
        {links.map(({ label, href, name }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={name}
              className={LINK}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>

      <p className="text-cloth-soft col-span-full text-[15px]">
        &copy; {new Date().getFullYear()} jell. built with next.js
      </p>
    </footer>
  )
}
