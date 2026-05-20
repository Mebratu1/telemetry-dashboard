import type { ReactNode } from 'react'

type PageLayoutProps = {
  children: ReactNode
  /** Optional title shown below header on small screens */
  subtitle?: string
}

/**
 * Responsive content wrapper — works on phone, tablet, desktop, and wide monitors.
 * Uses fluid padding, max-width, and safe-area insets.
 */
export function PageLayout({ children, subtitle }: PageLayoutProps) {
  return (
    <div className="page-layout w-full">
      {subtitle ? (
        <p className="mb-4 text-sm text-gray-400 md:hidden">{subtitle}</p>
      ) : null}
      <div className="page-grid">{children}</div>
    </div>
  )
}

export function PageSection({
  children,
  className = '',
  as: Tag = 'section',
}: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div' | 'aside'
}) {
  const Component = Tag
  return <Component className={`page-section ${className}`.trim()}>{children}</Component>
}

export function StatsGrid({ children }: { children: ReactNode }) {
  return <section className="page-grid-stats" aria-label="Summary statistics">{children}</section>
}

export function MainContentGrid({ children }: { children: ReactNode }) {
  return <div className="page-grid-main">{children}</div>
}
