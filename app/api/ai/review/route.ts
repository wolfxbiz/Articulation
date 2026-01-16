import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { AIReviewRequest } from '@/lib/types'
import { reviewArticulation } from '@/lib/ai'
import { transitionState } from '@/lib/state-machine'

/**
 * POST /api/ai/review
 * Get AI review of articulation or submit answer to AI question
 */
export async function POST(request: NextRequest) {
    try {
        const body: AIReviewRequest = await request.json()
        const { objectId, userAnswer } = body

        if (!objectId) {
            return NextResponse.json(
                { error: 'objectId is required' },
                { status: 400 }
            )
        }

        // Verify object is in AI_REVIEW state
        const object = await prisma.object.findUnique({
            where: { id: objectId },
        })

        if (!object) {
            return NextResponse.json(
                { error: 'Object not found' },
                { status: 404 }
            )
        }

        if (object.state !== 'AI_REVIEW') {
            return NextResponse.json(
                { error: 'Invalid state for AI review' },
                { status: 400 }
            )
        }

        // Get latest articulation
        const articulation = await prisma.articulation.findFirst({
            where: { objectId },
            orderBy: { createdAt: 'desc' },
        })

        if (!articulation) {
            return NextResponse.json(
                { error: 'No articulation found' },
                { status: 404 }
            )
        }

        // Check if there's existing feedback
        const existingFeedback = await prisma.aIFeedback.findFirst({
            where: { articulationId: articulation.id },
            orderBy: { createdAt: 'desc' },
        })

        // If user is submitting an answer
        if (userAnswer) {
            if (!existingFeedback) {
                return NextResponse.json(
                    { error: 'No question to answer' },
                    { status: 400 }
                )
            }

            // Update feedback with user's answer
            await prisma.aIFeedback.update({
                where: { id: existingFeedback.id },
                data: { userAnswer },
            })

            // Transition to COMPRESSION state
            await transitionState(objectId, 'AI_REVIEW')

            return NextResponse.json({ success: true, canProceed: true })
        }

        // If feedback already exists, return it
        if (existingFeedback) {
            return NextResponse.json({
                issues: JSON.parse(existingFeedback.issues),
                question: existingFeedback.question,
            })
        }

        // Generate new AI review
        const aiReview = await reviewArticulation({
            whatItIs: articulation.whatItIs,
            whyItExists: articulation.whyItExists,
            howItWorks: articulation.howItWorks,
            mustStayTrue: articulation.mustStayTrue,
            howItFails: articulation.howItFails,
        })

        // Save AI feedback
        await prisma.aIFeedback.create({
            data: {
                articulationId: articulation.id,
                issues: JSON.stringify(aiReview.issues),
                question: aiReview.question,
            },
        })

        return NextResponse.json(aiReview)
    } catch (error) {
        console.error('Error in AI review:', error)
        return NextResponse.json(
            { error: 'Failed to process AI review' },
            { status: 500 }
        )
    }
}

/**
 * GET /api/ai/review?objectId=xxx
 * Get existing AI feedback
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const objectId = searchParams.get('objectId')

        if (!objectId) {
            return NextResponse.json(
                { error: 'objectId is required' },
                { status: 400 }
            )
        }

        const articulation = await prisma.articulation.findFirst({
            where: { objectId },
            orderBy: { createdAt: 'desc' },
            include: {
                aiFeedback: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
            },
        })

        if (!articulation || !articulation.aiFeedback[0]) {
            return NextResponse.json(
                { error: 'No feedback found' },
                { status: 404 }
            )
        }

        const feedback = articulation.aiFeedback[0]
        return NextResponse.json({
            issues: JSON.parse(feedback.issues),
            question: feedback.question,
            userAnswer: feedback.userAnswer,
        })
    } catch (error) {
        console.error('Error fetching AI review:', error)
        return NextResponse.json(
            { error: 'Failed to fetch AI review' },
            { status: 500 }
        )
    }
}
