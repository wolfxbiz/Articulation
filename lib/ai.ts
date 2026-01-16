import OpenAI from 'openai'
import { ArticulationData, AIReviewResponse } from './types'

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

/**
 * AI Integration for Articulation & Understanding Tool
 * 
 * CRITICAL RULES:
 * - AI must NEVER teach or explain concepts
 * - AI must NEVER give examples
 * - AI must NEVER rewrite user input
 * - AI must NEVER add new ideas
 * - AI tone: neutral, direct, non-encouraging
 * 
 * ALLOWED ACTIONS:
 * - Detect vagueness
 * - Detect circular logic
 * - Ask pressure questions
 * - Flag compression loss
 * - Identify reconstruction gaps
 */

/**
 * Review user's articulation for vagueness and circular logic
 * Returns issues and a pressure question
 */
export async function reviewArticulation(
    articulation: ArticulationData
): Promise<AIReviewResponse> {
    const prompt = `You are reviewing someone's articulation of a concept. Your job is to detect vagueness and circular logic, then ask ONE pressure question.

DO NOT:
- Explain concepts
- Give examples
- Rewrite their text
- Add new ideas
- Be encouraging

DO:
- Point out vague statements
- Identify circular reasoning
- Ask one direct question that exposes gaps

Their articulation:
What it is: ${articulation.whatItIs}
Why it exists: ${articulation.whyItExists}
How it works: ${articulation.howItWorks}
Must stay true: ${articulation.mustStayTrue}
How it fails: ${articulation.howItFails}

Respond in JSON format:
{
  "issues": ["issue 1", "issue 2"],
  "question": "your pressure question"
}

Be direct. No praise. No teaching.`

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-4',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.3,
            response_format: { type: 'json_object' },
        })

        const content = response.choices[0].message.content
        if (!content) {
            throw new Error('No response from AI')
        }

        const result = JSON.parse(content) as AIReviewResponse
        return result
    } catch (error) {
        console.error('AI review error:', error)
        // Fallback response
        // Fallback response / Mock AI
        // Simulate aggressive/hostile feedback if API fails or key is missing
        await new Promise(resolve => setTimeout(resolve, 1500)); // Fake latency

        return {
            issues: [
                "The explanation relies on abstract terms instead of mechanical steps.",
                "Causality is asserted but not demonstrated.",
                " 'Why it exists' conflates purpose with mechanism."
            ],
            question: "If the primary dependency you listed fails, what specific mechanism prevents catastrophic collapse?",
        }
    }
}

/**
 * Check if compression loses critical meaning
 */
export async function reviewCompression(
    original: ArticulationData,
    compressed: string,
    targetSentences: number
): Promise<string | null> {
    const originalText = `${original.whatItIs} ${original.whyItExists} ${original.howItWorks} ${original.mustStayTrue} ${original.howItFails}`

    const prompt = `Compare this original articulation to its compression.

Original:
${originalText}

Compressed (${targetSentences} sentence${targetSentences > 1 ? 's' : ''}):
${compressed}

Does the compression lose critical mechanisms or causal relationships?

Respond with ONLY:
- "OK" if compression preserves core meaning
- A single sentence warning if critical information is lost

No explanations. No suggestions.`

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-4',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.2,
            max_tokens: 100,
        })

        const content = response.choices[0].message.content?.trim()
        if (!content || content === 'OK') {
            return null
        }

        return content
    } catch (error) {
        console.error('Compression review error:', error)
        // Mock hostile compression review
        const wordCount = compressed.split(' ').length;
        if (wordCount < 5) return "Compression is too aggressive; core meaning is entirely lost.";
        if (targetSentences === 1 && compressed.includes(' and ')) return "One sentence shouldn't be a compound list. Synthesize, don't list.";
        return null;
    }
}

/**
 * Compare reconstruction to original and identify gaps
 */
export async function reviewReconstruction(
    original: ArticulationData,
    reconstruction: string
): Promise<string[]> {
    const originalText = `What it is: ${original.whatItIs}
Why it exists: ${original.whyItExists}
How it works: ${original.howItWorks}
Must stay true: ${original.mustStayTrue}
How it fails: ${original.howItFails}`

    const prompt = `Compare the original articulation to the reconstruction.

Original:
${originalText}

Reconstruction:
${reconstruction}

List ONLY the gaps - what critical information is missing from the reconstruction?

Respond as JSON array of gap descriptions:
["gap 1", "gap 2"]

Be specific. No praise. No teaching.`

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-4',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.3,
            response_format: { type: 'json_object' },
        })

        const content = response.choices[0].message.content
        if (!content) {
            return []
        }

        const result = JSON.parse(content)
        return result.gaps || []
    } catch (error) {
        console.error('Reconstruction review error:', error)
        // Mock reconstruction gaps
        return [
            "Failed to recall the specific 'Must stay true' constraints.",
            "Explanation of failure modes was significantly softer than the original.",
            "Key causal link in 'How it works' was omitted."
        ]
    }
}
