// TypeScript types for the Articulation & Understanding Tool

export type ObjectState =
    | 'START'
    | 'ARTICULATION'
    | 'AI_REVIEW'
    | 'COMPRESSION'
    | 'WAIT'
    | 'RECONSTRUCTION'
    | 'DONE'

export interface ArticulationData {
    whatItIs: string
    whyItExists: string
    howItWorks: string
    mustStayTrue: string
    howItFails: string
}

export interface ValidationResult {
    isValid: boolean
    errors: ValidationError[]
}

export interface ValidationError {
    field: string
    message: string
    type: 'banned_phrase' | 'character_limit' | 'empty_causality' | 'duplicate'
}

export interface AIReviewResponse {
    issues: string[]
    question: string
}

export interface CompressionData {
    threeSentence: string
    oneSentence?: string
}

export interface ReconstructionData {
    reconstructedText: string
}

export interface CreateObjectRequest {
    title: string
}

export interface CreateObjectResponse {
    objectId: string
    state: ObjectState
}

export interface SaveArticulationRequest {
    objectId: string
    articulation: ArticulationData
}

export interface SaveArticulationResponse {
    success: boolean
    articulationId: string
    errors?: ValidationError[]
}

export interface AIReviewRequest {
    objectId: string
    userAnswer: string
}

export interface CompressRequest {
    objectId: string
    step: 1 | 2
    content: string
}

export interface CompressResponse {
    success: boolean
    warning?: string
}

export interface ReconstructRequest {
    objectId: string
    reconstructedText: string
}

export interface ReconstructResponse {
    success: boolean
    gaps: string[]
}
