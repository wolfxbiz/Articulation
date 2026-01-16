import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { ReconstructRequest, ReconstructResponse } from '@/lib/types'
import { reviewReconstruction } from '@/lib/ai'
import { canReconstruct, transitionState } from '@/lib/state-machine'

/**
 * POST /api/reconstruct
 * Save reconstruction and get gap analysis
 */
export async function POST(request: NextRequest) {
    try {
        const body: ReconstructRequest = await request.json()
        const { objectId, reconstructedText } = body

        if (!objectId || !reconstructedText) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Verify object is in WAIT state
        const object = await prisma.object.findUnique({
            where: { id: objectId },
        })

        if (!object) {
            return NextResponse.json(
                { error: 'Object not found' },
                { status: 404 }
            )
        }

        if (object.state !== 'WAIT') {
            return NextResponse.json(
                { error: 'Invalid state for reconstruction' },
                { status: 400 }
            )
        }

        // Check if wait period has passed
        const canDoReconstruction = await canReconstruct(objectId)
        if (!canDoReconstruction) {
            return NextResponse.json(
                { error: 'Wait period has not passed yet' },
                { status: 400 }
            )
        }

        // Get original articulation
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

        // Get AI gap analysis
        const gaps = await reviewReconstruction(
            {
                whatItIs: articulation.whatItIs,
                whyItExists: articulation.whyItExists,
                howItWorks: articulation.howItWorks,
                mustStayTrue: articulation.mustStayTrue,
                howItFails: articulation.howItFails,
            },
            reconstructedText
        )

        // Save reconstruction
        await prisma.reconstruction.create({
            data: {
                objectId,
                reconstructedText,
                aiGapSummary: JSON.stringify(gaps),
            },
        })

        // Transition to DONE state
        await transitionState(objectId, 'WAIT')

        // Log metrics
        await prisma.metric.create({
            data: {
                objectId,
                metricType: 'reconstruction_gap_count',
                value: gaps.length,
                metadata: JSON.stringify({ gaps }),
            },
        })

        const response: ReconstructResponse = {
            success: true,
            gaps,
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error saving reconstruction:', error)
        return NextResponse.json(
            { error: 'Failed to save reconstruction' },
            { status: 500 }
        )
    }
}

/**
 * GET /api/reconstruct?objectId=xxx
 * Check if reconstruction is available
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

        const object = await prisma.object.findUnique({
            where: { id: objectId },
        })

        if (!object) {
            return NextResponse.json(
                { error: 'Object not found' },
                { status: 404 }
            )
        }

        const available = await canReconstruct(objectId)

        return NextResponse.json({
            available,
            waitUntil: object.waitUntil,
            state: object.state,
        })
    } catch (error) {
        console.error('Error checking reconstruction:', error)
        return NextResponse.json(
            { error: 'Failed to check reconstruction' },
            { status: 500 }
        )
    }
}
