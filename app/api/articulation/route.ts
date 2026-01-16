import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { SaveArticulationRequest, SaveArticulationResponse } from '@/lib/types'
import { validateArticulation } from '@/lib/validation'
import { transitionState } from '@/lib/state-machine'

/**
 * POST /api/articulation
 * Saves user's articulation with validation
 */
export async function POST(request: NextRequest) {
    try {
        const body: SaveArticulationRequest = await request.json()

        // Validate all fields are present
        if (!body.objectId || !body.articulation) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        const { objectId, articulation } = body

        // Verify object exists and is in correct state
        const object = await prisma.object.findUnique({
            where: { id: objectId },
        })

        if (!object) {
            return NextResponse.json(
                { error: 'Object not found' },
                { status: 404 }
            )
        }

        if (object.state !== 'START' && object.state !== 'ARTICULATION') {
            return NextResponse.json(
                { error: 'Invalid state for articulation' },
                { status: 400 }
            )
        }

        // Validate articulation
        const validation = validateArticulation(articulation)
        if (!validation.isValid) {
            const response: SaveArticulationResponse = {
                success: false,
                articulationId: '',
                errors: validation.errors,
            }
            return NextResponse.json(response, { status: 400 })
        }

        // Get version number
        const existingCount = await prisma.articulation.count({
            where: { objectId },
        })

        // Save articulation
        const saved = await prisma.articulation.create({
            data: {
                objectId,
                version: existingCount + 1,
                whatItIs: articulation.whatItIs,
                whyItExists: articulation.whyItExists,
                howItWorks: articulation.howItWorks,
                mustStayTrue: articulation.mustStayTrue,
                howItFails: articulation.howItFails,
            },
        })

        // Transition to AI_REVIEW state
        if (object.state === 'START') {
            // Move START -> ARTICULATION
            await transitionState(objectId, 'START')
            // Then Move ARTICULATION -> AI_REVIEW
            await transitionState(objectId, 'ARTICULATION')
        } else if (object.state === 'ARTICULATION') {
            await transitionState(objectId, 'ARTICULATION')
        }

        // Log metrics
        await prisma.metric.create({
            data: {
                objectId,
                metricType: 'revision_count',
                value: existingCount + 1,
                metadata: JSON.stringify({ articulationId: saved.id }),
            },
        })

        const response: SaveArticulationResponse = {
            success: true,
            articulationId: saved.id,
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error saving articulation:', error)
        return NextResponse.json(
            { error: 'Failed to save articulation' },
            { status: 500 }
        )
    }
}

/**
 * GET /api/articulation?objectId=xxx
 * Get latest articulation for an object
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
        })

        if (!articulation) {
            return NextResponse.json(
                { error: 'No articulation found' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            whatItIs: articulation.whatItIs,
            whyItExists: articulation.whyItExists,
            howItWorks: articulation.howItWorks,
            mustStayTrue: articulation.mustStayTrue,
            howItFails: articulation.howItFails,
        })
    } catch (error) {
        console.error('Error fetching articulation:', error)
        return NextResponse.json(
            { error: 'Failed to fetch articulation' },
            { status: 500 }
        )
    }
}
