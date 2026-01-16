'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ObjectState } from '@/lib/types'

interface StateGuardProps {
    objectId: string
    requiredState: ObjectState
    children: React.ReactNode
}

export default function StateGuard({ objectId, requiredState, children }: StateGuardProps) {
    const router = useRouter()
    const [isValid, setIsValid] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        async function checkState() {
            try {
                const response = await fetch(`/api/object/${objectId}/state`)
                const data = await response.json()

                if (data.state !== requiredState) {
                    // Redirect to appropriate page based on state
                    switch (data.state) {
                        case 'START':
                            router.push(`/articulate/${objectId}`)
                            break
                        case 'ARTICULATION':
                            router.push(`/articulate/${objectId}`)
                            break
                        case 'AI_REVIEW':
                            router.push(`/review/${objectId}`)
                            break
                        case 'COMPRESSION':
                            router.push(`/compress/${objectId}`)
                            break
                        case 'WAIT':
                            router.push(`/reconstruct/${objectId}`)
                            break
                        case 'RECONSTRUCTION':
                            router.push(`/reconstruct/${objectId}`)
                            break
                        case 'DONE':
                            router.push(`/`)
                            break
                    }
                } else {
                    setIsValid(true)
                }
            } catch (error) {
                console.error('State check error:', error)
                router.push('/')
            } finally {
                setIsLoading(false)
            }
        }

        checkState()
    }, [objectId, requiredState, router])

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-gray-400">Loading...</div>
            </div>
        )
    }

    if (!isValid) {
        return null
    }

    return <>{children}</>
}
