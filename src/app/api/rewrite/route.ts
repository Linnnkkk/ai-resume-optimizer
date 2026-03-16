import { NextRequest, NextResponse } from 'next/server'

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || ''
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions'

// Simple in-memory rate limiting for demo
// In production, use a proper rate limiter with Redis/KV
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()
const FREE_LIMIT = 1 // Only 1 free rewrite per IP per day

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000

  const record = rateLimitMap.get(ip)

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + dayMs })
    return { allowed: true, remaining: FREE_LIMIT - 1 }
  }

  if (record.count >= FREE_LIMIT) {
    return { allowed: false, remaining: 0 }
  }

  record.count++
  return { allowed: true, remaining: FREE_LIMIT - record.count }
}

export async function POST(request: NextRequest) {
  try {
    const { resume, jobDescription } = await request.json()

    if (!resume?.trim()) {
      return NextResponse.json({ error: 'Resume is required' }, { status: 400 })
    }

    if (!DEEPSEEK_API_KEY) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
    }

    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown'
    const { allowed, remaining } = checkRateLimit(ip)

    if (!allowed) {
      return NextResponse.json({
        error: 'Free limit reached. Please upgrade to Pro for unlimited rewrites.',
        needsUpgrade: true,
      }, { status: 429 })
    }

    const systemPrompt = `You are an expert resume writer. Rewrite resumes to be more impactful, ATS-friendly, and achievement-focused.

Rules:
1. Use strong action verbs (Led, Developed, Increased, Reduced, etc.)
2. Add quantifiable achievements where possible (numbers, percentages, $ amounts)
3. Keep the same information structure but enhance the language
4. Make it ATS-friendly with relevant keywords
5. Keep it concise and professional
6. Do NOT invent fake achievements - only enhance existing content

Output ONLY the rewritten resume text, no explanations or JSON.`

    const userPrompt = jobDescription
      ? `Rewrite this resume to be optimized for the following job:

JOB DESCRIPTION:
${jobDescription}

RESUME:
${resume}`
      : `Rewrite this resume to be more impactful and ATS-friendly:

${resume}`

    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 3000,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('DeepSeek API error:', error)
      return NextResponse.json({ error: 'AI service error' }, { status: 500 })
    }

    const data = await response.json()
    const rewrittenResume = data.choices?.[0]?.message?.content || ''

    return NextResponse.json({
      rewrittenResume,
      remaining,
    })

  } catch (error) {
    console.error('Rewrite error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
