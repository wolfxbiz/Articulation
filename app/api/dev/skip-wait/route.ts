import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * POST /api/dev/skip-wait
 * Development only: Skips the 24h wait period by setting waitUntil to the past
 */
export async function POST(request: NextRequest) {
    if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
            { error: 'Not available in production' },
            { status: 403 }
        )
    }

    try {
        const body = await request.json()
        const { objectId } = body

        if (!objectId) {
            return NextResponse.json(
                { error: 'objectId is required' },
                { status: 400 }
            )
        }

        // Set waitUntil to 1 hour ago
        const pastDate = new Date()
        pastDate.setHours(pastDate.getHours() - 1)

        await prisma.object.update({
            where: { id: objectId },
            data: {
                waitUntil: pastDate,
            },
        })

        return NextResponse.json({ success: true, skipped: true })
    } catch (error) {
        console.error('Error skipping wait:', error)
        return NextResponse.json(
            { error: 'Failed to skip wait' },
            { status: 500 }
        )
    }
}
