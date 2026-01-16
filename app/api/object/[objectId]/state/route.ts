import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ objectId: string }> }
) {
    try {
        const params = await props.params
        const objectId = params.objectId

        const object = await prisma.object.findUnique({
            where: { id: objectId },
            select: { state: true, waitUntil: true },
        })

        if (!object) {
            return NextResponse.json(
                { error: 'Object not found' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            state: object.state,
            waitUntil: object.waitUntil,
        })
    } catch (error) {
        console.error('Error fetching state:', error)
        return NextResponse.json(
            { error: 'Failed to fetch state' },
            { status: 500 }
        )
    }
}
