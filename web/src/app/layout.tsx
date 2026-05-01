import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: 'MediaEditor - Cinematic Media Studio',
  description: 'AI-powered media editing via natural language',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {/* Atmospheric effects - Film grain & vignette */}
        <div className="film-grain" />
        <div className="vignette" />

        {/* Ambient glow effects */}
        <div className="ambient-glow" style={{ top: '10%', left: '20%', opacity: 0.2 }} />
        <div className="ambient-glow" style={{ bottom: '20%', right: '15%', opacity: 0.15 }} />

        {children}
      </body>
    </html>
  )
}