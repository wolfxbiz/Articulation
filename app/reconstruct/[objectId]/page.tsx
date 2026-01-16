'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { Toast } from '@/components/Toast'

export default function ReconstructPage() {
    const params = useParams()
    const objectId = params.objectId as string
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(true)
    const [isAvailable, setIsAvailable] = useState(false)
    const [waitUntil, setWaitUntil] = useState<Date | null>(null)
    const [reconstructedText, setReconstructedText] = useState('')
    const [gaps, setGaps] = useState<string[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isComplete, setIsComplete] = useState(false)
    const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null)

    useEffect(() => {
        async function checkAvailability() {
            try {
                const response = await fetch(`/api/reconstruct?objectId=${objectId}`)
                if (response.ok) {
                    const data = await response.json()
                    setIsAvailable(data.available)
                    if (data.waitUntil) {
                        setWaitUntil(new Date(data.waitUntil))
                    }
                }
            } catch (error) {
                console.error('Error checking availability:', error)
            } finally {
                setIsLoading(false)
            }
        }

        checkAvailability()
    }, [objectId])

    async function handleSkipWait() {
        if (!confirm('Are you sure you want to skip the wait period? This is a dev-only action.')) return

        setIsLoading(true)
        try {
            const response = await fetch('/api/dev/skip-wait', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ objectId }),
            })

            if (response.ok) {
                setToast({ message: 'Wait skipped! Refreshing...', type: 'success' })
                // Refresh availability
                const checkResponse = await fetch(`/api/reconstruct?objectId=${objectId}`)
                if (checkResponse.ok) {
                    const data = await checkResponse.json()
                    setIsAvailable(data.available)
                    if (data.waitUntil) {
                        setWaitUntil(new Date(data.waitUntil))
                    }
                }
            } else {
                setToast({ message: 'Failed to skip wait', type: 'error' })
            }
        } catch (error) {
            console.error('Error:', error)
            setToast({ message: 'Error skipping wait', type: 'error' })
        } finally {
            setIsLoading(false)
        }
    }

    async function handleSubmit() {
        if (!reconstructedText.trim()) return

        setIsSubmitting(true)
        try {
            const response = await fetch('/api/reconstruct', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    objectId,
                    reconstructedText: reconstructedText.trim(),
                }),
            })

            if (response.ok) {
                const data = await response.json()
                setGaps(data.gaps)
                setIsComplete(true)
            } else {
                const data = await response.json()
                setToast({ message: data.error || 'Failed to submit reconstruction', type: 'error' })
            }
        } catch (error) {
            console.error('Error:', error)
            setToast({ message: 'An error occurred', type: 'error' })
        } finally {
            setIsSubmitting(false)
        }
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-gray-400">Loading...</div>
            </div>
        )
    }

    if (!isAvailable && waitUntil) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
                <div className="max-w-2xl w-full bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 text-center space-y-4">
                    <h1 className="text-3xl font-bold text-gray-100">
                        Reconstruction Locked
                    </h1>
                    <p className="text-gray-400">
                        You must wait before attempting reconstruction.
                    </p>
                    <p className="text-2xl text-blue-400">
                        Available {formatDistanceToNow(waitUntil, { addSuffix: true })}
                    </p>
                    <div className="flex flex-col gap-3 mt-6">
                        <button
                            onClick={() => router.push('/')}
                            className="w-full px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors duration-200"
                        >
                            Back to Home
                        </button>

                        {/* Dev-only skip button */}
                        <button
                            onClick={handleSkipWait}
                            className="w-full px-6 py-2 bg-transparent border border-gray-700 hover:bg-gray-800 text-gray-400 font-medium rounded-lg transition-colors duration-200 text-sm"
                        >
                            [Dev Mode] Skip Wait Period
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    if (isComplete) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-12 px-4">
                <div className="max-w-3xl mx-auto space-y-8">
                    <div className="text-center">
                        <h1 className="text-3xl font-bold text-gray-100">
                            Reconstruction Complete
                        </h1>
                    </div>

                    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-6">
                        <div>
                            <h2 className="text-xl font-semibold text-gray-200 mb-4">Your Reconstruction</h2>
                            <p className="text-gray-300">{reconstructedText}</p>
                        </div>

                        {gaps.length > 0 ? (
                            <div className="bg-red-900/20 border border-red-500 rounded-lg p-6 space-y-3">
                                <h3 className="text-red-400 font-medium">Gaps Identified:</h3>
                                <ul className="list-disc list-inside space-y-2">
                                    {gaps.map((gap, index) => (
                                        <li key={index} className="text-red-300">{gap}</li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <div className="bg-green-900/20 border border-green-500 rounded-lg p-6">
                                <p className="text-green-400">No significant gaps detected.</p>
                            </div>
                        )}

                        <button
                            onClick={() => router.push('/')}
                            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200"
                        >
                            Start New Articulation
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-12 px-4">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <div className="max-w-3xl mx-auto space-y-8">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-100">
                        Reconstruction
                    </h1>
                    <p className="text-gray-400 mt-2">
                        Reconstruct your articulation from memory
                    </p>
                </div>

                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-6">
                    <div className="bg-yellow-900/20 border border-yellow-500 rounded-lg p-4">
                        <p className="text-yellow-400 text-sm">
                            Do not reference your original articulation. Write from memory only.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <label className="block text-sm font-medium text-gray-200">
                            Reconstruct your full articulation
                        </label>
                        <textarea
                            value={reconstructedText}
                            onChange={(e) => setReconstructedText(e.target.value)}
                            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                            rows={12}
                            placeholder=""
                        />
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={!reconstructedText.trim() || isSubmitting}
                        className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
                    >
                        {isSubmitting ? 'Analyzing...' : 'Submit Reconstruction'}
                    </button>
                </div>
            </div>
        </div>
    )
}
