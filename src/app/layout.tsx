import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AI Resume Optimizer - Land Your Dream Job',
  description: 'AI-powered resume optimization tool. Get instant feedback, ATS optimization, and professional rewriting to land more interviews.',
  keywords: 'resume optimizer, AI resume, ATS friendly, job search, career',
  openGraph: {
    title: 'AI Resume Optimizer',
    description: 'Optimize your resume with AI. Get more interviews.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
