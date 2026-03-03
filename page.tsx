'use client'

import { useState } from 'react'
import ResumeUpload from '@/components/ResumeUpload'
import JobDescriptionInput from '@/components/JobDescriptionInput'
import ResultsDisplay from '@/components/ResultsDisplay'

interface AnalysisResult {
  matchScore: number
  resumeSkills: string[]
  jobSkills: string[]
  matchedSkills: string[]
  missingSkills: string[]
  suggestions: string[]
  keywordGaps: { keyword: string; importance: string }[]
}

export default function Home() {
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [results, setResults] = useState<AnalysisResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async () => {
    if (!resumeFile || !jobDescription.trim()) {
      setError('Please upload a resume and enter a job description')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('resume', resumeFile)
      formData.append('jobDescription', jobDescription)

      const response = await fetch('http://localhost:5000/api/analyze', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error('Analysis failed')
      }

      const data = await response.json()
      setResults(data)
    } catch (err) {
      setError('Failed to analyze. Make sure the backend server is running.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="main-container">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <h1 className="logo-text gradient-text">AI Resume Matcher</h1>
        </div>
        <p className="tagline">Match your resume to job descriptions</p>
      </header>

      {/* Main Content */}
      <div className="content-grid">
        {/* Left Column - Input */}
        <div className="input-column">
          <div className="card">
            <ResumeUpload onFileSelect={setResumeFile} selectedFile={resumeFile} />
            <JobDescriptionInput value={jobDescription} onChange={setJobDescription} />

            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            <button
              className="btn btn-primary analyze-btn"
              onClick={handleAnalyze}
              disabled={isLoading || !resumeFile || !jobDescription.trim()}
            >
              {isLoading ? (
                <>
                  <span className="loading"></span>
                  Analyzing...
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                  Analyze Match
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column - Results */}
        <div className="results-column">
          <ResultsDisplay results={results} isLoading={isLoading} />
        </div>
      </div>

      {/* Footer */}
      <footer className="footer">
        <p>Built with ❤️ by <strong>Priya Prabha</strong> using Next.js and Express</p>
      </footer>

      <style jsx>{`
        .main-container {
          min-height: 100vh;
          padding: 2rem;
          position: relative;
          z-index: 1;
        }

        .header {
          text-align: center;
          margin-bottom: 3rem;
          animation: fadeIn 0.8s ease-out;
        }

        .logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          margin-bottom: 0.5rem;
        }

        .logo svg {
          color: var(--accent-primary);
        }

        .logo-text {
          font-size: 2.5rem;
          font-weight: 800;
          letter-spacing: -0.02em;
        }

        .tagline {
          color: var(--text-secondary);
          font-size: 1.1rem;
        }

        .content-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2rem;
          max-width: 1600px;
          margin: 0 auto;
          animation: fadeIn 1s ease-out;
        }

        .input-column,
        .results-column {
          animation: slideIn 0.8s ease-out;
        }

        .results-column {
          animation-delay: 0.2s;
        }

        .card {
          background: var(--bg-secondary);
          border-radius: var(--radius-lg);
          padding: var(--spacing-lg);
          border: 1px solid var(--border-color);
        }

        .error-message {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #ef4444;
          padding: 1rem;
          border-radius: var(--radius-md);
          margin-bottom: 1.5rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          animation: fadeIn 0.3s ease-out;
        }

        .error-icon {
          font-size: 1.25rem;
        }

        .analyze-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          font-size: 1.1rem;
          padding: 1.25rem;
        }

        .analyze-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none !important;
        }

        .footer {
          text-align: center;
          margin-top: 4rem;
          padding-top: 2rem;
          border-top: 1px solid var(--border-color);
          color: var(--text-tertiary);
          font-size: 0.9rem;
        }

        @media (max-width: 1024px) {
          .content-grid {
            grid-template-columns: 1fr;
          }

          .logo-text {
            font-size: 2rem;
          }
        }

        @media (max-width: 640px) {
          .main-container {
            padding: 1rem;
          }

          .logo-text {
            font-size: 1.5rem;
          }

          .tagline {
            font-size: 0.9rem;
          }
        }
      `}</style>
    </main>
  )
}
