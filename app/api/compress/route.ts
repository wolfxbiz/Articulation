import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { CompressRequest, CompressResponse } from '@/lib/types'
import { reviewCompression } from '@/lib/ai'
import { transitionState } from '@/lib/state-machine'

/**
 * POST /api/compress
 * Save compression (3-sentence or 1-sentence)
 */
export async function POST(request: NextRequest) {
    try {
        const body: CompressRequest = await request.json()
        const { objectId, step, content } = body

        if (!objectId || !step || !content) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Verify object is in COMPRESSION state
        const object = await prisma.object.findUnique({
            where: { id: objectId },
        })

        if (!object) {
            return NextResponse.json(
                { error: 'Object not found' },
                { status: 404 }
            )
        }

        if (object.state !== 'COMPRESSION') {
            return NextResponse.json(
                { error: 'Invalid state for compression' },
                { status: 400 }
            )
        }

        // Get latest articulation for AI review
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

        // Get or create compression record
        let compression = await prisma.compression.findFirst({
            where: { objectId },
            orderBy: { createdAt: 'desc' },
        })

        if (step === 1) {
            // Step 1: 3-sentence compression
            const aiWarning = await reviewCompression(
                {
                    whatItIs: articulation.whatItIs,
                    whyItExists: articulation.whyItExists,
                    howItWorks: articulation.howItWorks,
                    mustStayTrue: articulation.mustStayTrue,
                    howItFails: articulation.howItFails,
                },
                content,
                3
            )

            compression = await prisma.compression.create({
                data: {
                    objectId,
                    threeSentence: content,
                    aiWarning,
                },
            })

            // Log metric
            await prisma.metric.create({
                data: {
                    objectId,
                    metricType: 'compression_ratio',
                    value: content.length / (articulation.whatItIs.length + articulation.whyItExists.length + articulation.howItWorks.length + articulation.mustStayTrue.length + articulation.howItFails.length),
                    metadata: JSON.stringify({ step: 1 }),
                },
            })

            const response: CompressResponse = {
                success: true,
                warning: aiWarning || undefined,
            }

            return NextResponse.json(response)
        } else if (step === 2) {
            // Step 2: 1-sentence compression
            if (!compression) {
                return NextResponse.json(
                    { error: 'Must complete step 1 first' },
                    { status: 400 }
                )
            }

            const aiWarning = await reviewCompression(
                {
                    whatItIs: articulation.whatItIs,
                    whyItExists: articulation.whyItExists,
                    howItWorks: articulation.howItWorks,
                    mustStayTrue: articulation.mustStayTrue,
                    howItFails: articulation.howItFails,
                },
                content,
                1
            )

            await prisma.compression.update({
                where: { id: compression.id },
                data: {
                    oneSentence: content,
                    aiWarning: aiWarning || compression.aiWarning,
                },
            })

            // Transition to WAIT state
            await transitionState(objectId, 'COMPRESSION')

            // Log metric
            await prisma.metric.create({
                data: {
                    objectId,
                    metricType: 'compression_ratio',
                    value: content.length / (articulation.whatItIs.length + articulation.whyItExists.length + articulation.howItWorks.length + articulation.mustStayTrue.length + articulation.howItFails.length),
                    metadata: JSON.stringify({ step: 2 }),
                },
            })

            const response: CompressResponse = {
                success: true,
                warning: aiWarning || undefined,
            }

            return NextResponse.json(response)
        } else {
            return NextResponse.json(
                { error: 'Invalid step' },
                { status: 400 }
            )
        }
    } catch (error) {
        console.error('Error saving compression:', error)
        return NextResponse.json(
            { error: 'Failed to save compression' },
            { status: 500 }
        )
    }
}

/**
 * GET /api/compress?objectId=xxx
 * Get existing compression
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

        const compression = await prisma.compression.findFirst({
            where: { objectId },
            orderBy: { createdAt: 'desc' },
        })

        if (!compression) {
            return NextResponse.json(
                { error: 'No compression found' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            threeSentence: compression.threeSentence,
            oneSentence: compression.oneSentence,
            aiWarning: compression.aiWarning,
        })
    } catch (error) {
        console.error('Error fetching compression:', error)
        return NextResponse.json(
            { error: 'Failed to fetch compression' },
            { status: 500 }
        )
    }
}
