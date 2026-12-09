import type { ReactNode } from 'react'

interface MainLayoutProps {
  header: ReactNode
  children: ReactNode
}

export default function MainLayout({ header, children }: MainLayoutProps) {
  return (
    <div className="app">
      {header}
      <main className="app__main">{children}</main>
    </div>
  )
}
