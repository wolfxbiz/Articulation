import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { CreateObjectRequest, CreateObjectResponse } from '@/lib/types'

/**
 * POST /api/object
 * Creates a new object to articulate
 */
export async function POST(request: NextRequest) {
    try {
        const body: CreateObjectRequest = await request.json()

        if (!body.title || body.title.trim().length === 0) {
            return NextResponse.json(
                { error: 'Title is required' },
                { status: 400 }
            )
        }

        const object = await prisma.object.create({
            data: {
                title: body.title.trim(),
                state: 'START',
            },
        })

        // Log metric
        await prisma.metric.create({
            data: {
                objectId: object.id,
                metricType: 'object_created',
                value: 1,
                metadata: JSON.stringify({ timestamp: new Date().toISOString() }),
            },
        })

        const response: CreateObjectResponse = {
            objectId: object.id,
            state: 'START',
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error creating object:', error)
        return NextResponse.json(
            { error: 'Failed to create object' },
            { status: 500 }
        )
    }
}
