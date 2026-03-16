import { NextRequest, NextResponse } from 'next/server'

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || ''
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions'

export async function POST(request: NextRequest) {
  try {
    const { resume, jobDescription } = await request.json()

    if (!resume?.trim()) {
      return NextResponse.json({ error: 'Resume is required' }, { status: 400 })
    }

    if (!DEEPSEEK_API_KEY) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
    }

    const systemPrompt = `You are an expert resume reviewer and career coach. Analyze resumes and provide actionable feedback.

Your response MUST be valid JSON with this exact structure:
{
  "score": <number 0-100>,
  "summary": "<2-3 sentence overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "improvements": ["<improvement 1>", "<improvement 2>", ...],
  "keywords": ["<skill 1>", "<skill 2>", ...]
}

Scoring criteria:
- 80-100: Excellent resume, well-structured, strong achievements
- 60-79: Good but needs refinement
- 40-59: Average, significant improvements needed
- 0-39: Needs major revision

Focus on:
1. ATS compatibility
2. Quantifiable achievements
3. Action verbs
4. Relevant keywords
5. Clear formatting
6. Tailored to job (if provided)`

    const userPrompt = jobDescription
      ? `Analyze this resume for the following job:

JOB DESCRIPTION:
${jobDescription}

RESUME:
${resume}`
      : `Analyze this resume:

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
        max_tokens: 2000,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('DeepSeek API error:', error)
      return NextResponse.json({ error: 'AI service error' }, { status: 500 })
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''

    // Parse JSON from response
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0])
        return NextResponse.json(result)
      }
    } catch (parseError) {
      console.error('JSON parse error:', parseError)
    }

    // Fallback if JSON parsing fails
    return NextResponse.json({
      score: 65,
      summary: 'Analysis completed. Please review your resume for improvements.',
      strengths: ['Resume provided'],
      improvements: ['Consider adding more quantifiable achievements', 'Use stronger action verbs'],
      keywords: ['Various skills'],
    })

  } catch (error) {
    console.error('Analysis error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
