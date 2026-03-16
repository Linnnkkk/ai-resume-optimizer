'use client'

import { useState } from 'react'

interface AnalysisResult {
  score: number
  summary: string
  strengths: string[]
  improvements: string[]
  keywords: string[]
  rewrittenResume?: string
}

export default function Home() {
  const [resume, setResume] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState('')
  const [showRewrite, setShowRewrite] = useState(false)

  const analyzeResume = async () => {
    if (!resume.trim()) {
      setError('Please paste your resume first')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume, jobDescription }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed')
      }

      setResult(data)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const rewriteResume = async () => {
    if (!resume.trim()) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume, jobDescription }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Rewrite failed')
      }

      setResult(prev => prev ? { ...prev, rewrittenResume: data.rewrittenResume } : data)
      setShowRewrite(true)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'score-excellent'
    if (score >= 60) return 'score-good'
    return 'score-needs-work'
  }

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            AI Resume Optimizer
          </h1>
          <p className="text-white/80 text-lg">
            Paste your resume, get instant AI feedback. Land more interviews.
          </p>
        </div>

        {/* Main Card */}
        <div className="glass-card p-6 md:p-8">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Resume Input */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Your Resume
              </label>
              <textarea
                value={resume}
                onChange={(e) => setResume(e.target.value)}
                placeholder="Paste your resume here..."
                className="min-h-[350px]"
              />
            </div>

            {/* Job Description Input */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Target Job Description <span className="text-gray-400">(Optional)</span>
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description you're applying for to get tailored advice..."
                className="min-h-[350px]"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-wrap gap-4 mt-6 justify-center">
            <button
              onClick={analyzeResume}
              disabled={loading}
              className="btn-primary flex items-center gap-2"
            >
              {loading && !showRewrite ? (
                <>
                  <span className="loading"></span>
                  Analyzing...
                </>
              ) : (
                'Analyze Resume'
              )}
            </button>

            {result && (
              <button
                onClick={rewriteResume}
                disabled={loading}
                className="btn-primary flex items-center gap-2"
                style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)' }}
              >
                {loading && showRewrite ? (
                  <>
                    <span className="loading"></span>
                    Rewriting...
                  </>
                ) : (
                  'Rewrite My Resume (Pro)'
                )}
              </button>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-center">
              {error}
            </div>
          )}

          {/* Results */}
          {result && (
            <div className="mt-8 space-y-6">
              {/* Score */}
              <div className="text-center">
                <span className={`score-badge ${getScoreColor(result.score)}`}>
                  Score: {result.score}/100
                </span>
              </div>

              {/* Summary */}
              <div className="result-box">
                <h3 className="font-bold text-lg mb-2">Summary</h3>
                <p className="text-gray-700">{result.summary}</p>
              </div>

              {/* Strengths */}
              {result.strengths.length > 0 && (
                <div className="result-box">
                  <h3 className="font-bold text-lg mb-2 text-green-700">Strengths</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {result.strengths.map((s, i) => (
                      <li key={i} className="text-gray-700">{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Improvements */}
              {result.improvements.length > 0 && (
                <div className="result-box">
                  <h3 className="font-bold text-lg mb-2 text-orange-700">Areas to Improve</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {result.improvements.map((s, i) => (
                      <li key={i} className="text-gray-700">{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Keywords */}
              {result.keywords.length > 0 && (
                <div className="result-box">
                  <h3 className="font-bold text-lg mb-2">Key Skills Detected</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.keywords.map((k, i) => (
                      <span key={i} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Rewritten Resume */}
              {result.rewrittenResume && (
                <div className="result-box">
                  <h3 className="font-bold text-lg mb-2 text-purple-700">Your Optimized Resume</h3>
                  <div className="bg-white p-4 rounded-lg border">
                    <pre className="whitespace-pre-wrap text-gray-700 font-sans text-sm">
                      {result.rewrittenResume}
                    </pre>
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(result.rewrittenResume || '')}
                    className="mt-3 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
                  >
                    Copy to Clipboard
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-white/60 text-sm">
          <p>Free resume analysis. Powered by AI.</p>
        </div>
      </div>
    </main>
  )
}
