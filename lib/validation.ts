import { ArticulationData, ValidationResult, ValidationError } from './types'

// Banned phrases that indicate vague thinking
const BANNED_PHRASES = [
    'it depends',
    'complex',
    'many factors',
    'various reasons',
    'multiple aspects',
    'generally',
    'usually',
    'sometimes',
    'often',
    'basically',
    'essentially',
    'kind of',
    'sort of',
    'in a way',
    'to some extent',
    'more or less',
]

// Character limits for each field
const CHAR_LIMITS = {
    whatItIs: 120,
    whyItExists: 120,
    howItWorks: 180,
    mustStayTrue: 120,
    howItFails: 120,
}

/**
 * Validates articulation data against all rules
 * This is BLOCKING validation - user cannot proceed if invalid
 */
export function validateArticulation(data: ArticulationData): ValidationResult {
    const errors: ValidationError[] = []

    // Check each field
    Object.entries(data).forEach(([field, value]) => {
        const fieldKey = field as keyof ArticulationData

        // 1. Check character limits
        const limit = CHAR_LIMITS[fieldKey]
        if (value.length > limit) {
            errors.push({
                field,
                message: `Exceeds ${limit} character limit`,
                type: 'character_limit',
            })
        }

        // 2. Check for banned phrases
        const lowerValue = value.toLowerCase()
        const foundBannedPhrases = BANNED_PHRASES.filter(phrase =>
            lowerValue.includes(phrase)
        )
        if (foundBannedPhrases.length > 0) {
            errors.push({
                field,
                message: `Contains vague language: ${foundBannedPhrases.join(', ')}`,
                type: 'banned_phrase',
            })
        }

        // 3. Check for empty causality (using "because" without mechanism)
        if (lowerValue.includes('because')) {
            // Simple heuristic: if "because" is followed by very few words, it's likely empty
            const becauseIndex = lowerValue.indexOf('because')
            const afterBecause = value.substring(becauseIndex + 7).trim()
            const wordsAfter = afterBecause.split(/\s+/).length

            if (wordsAfter < 3) {
                errors.push({
                    field,
                    message: 'Empty causality detected - explain the mechanism',
                    type: 'empty_causality',
                })
            }
        }
    })

    // 4. Check for duplicate sentences across fields
    const allSentences: { field: string; sentence: string }[] = []
    Object.entries(data).forEach(([field, value]) => {
        const sentences = value
            .split(/[.!?]+/)
            .map(s => s.trim().toLowerCase())
            .filter(s => s.length > 10) // Only check substantial sentences

        sentences.forEach(sentence => {
            allSentences.push({ field, sentence })
        })
    })

    // Find duplicates
    const sentenceMap = new Map<string, string[]>()
    allSentences.forEach(({ field, sentence }) => {
        if (!sentenceMap.has(sentence)) {
            sentenceMap.set(sentence, [])
        }
        sentenceMap.get(sentence)!.push(field)
    })

    sentenceMap.forEach((fields, sentence) => {
        if (fields.length > 1) {
            fields.forEach(field => {
                errors.push({
                    field,
                    message: `Duplicate content found in: ${fields.join(', ')}`,
                    type: 'duplicate',
                })
            })
        }
    })

    return {
        isValid: errors.length === 0,
        errors,
    }
}

/**
 * Check if a specific field contains banned phrases
 * Used for real-time validation in the UI
 */
export function containsBannedPhrases(text: string): string[] {
    const lowerText = text.toLowerCase()
    return BANNED_PHRASES.filter(phrase => lowerText.includes(phrase))
}

/**
 * Check if text exceeds character limit
 */
export function exceedsLimit(text: string, field: keyof ArticulationData): boolean {
    return text.length > CHAR_LIMITS[field]
}

/**
 * Get remaining characters for a field
 */
export function getRemainingChars(text: string, field: keyof ArticulationData): number {
    return CHAR_LIMITS[field] - text.length
}
