import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'AI Resume Matcher - Smart Job Match Analysis',
    description: 'Analyze your resume against job descriptions with AI-powered skill extraction, match scoring, and improvement suggestions.',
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
