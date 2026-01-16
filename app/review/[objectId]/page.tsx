'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArticulationData, AIReviewResponse } from '@/lib/types'
import { Toast } from '@/components/Toast'

export default function ReviewPage() {
    const params = useParams()
    const objectId = params.objectId as string
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(true)
    const [articulation, setArticulation] = useState<ArticulationData | null>(null)
    const [aiReview, setAiReview] = useState<AIReviewResponse | null>(null)
    const [userAnswer, setUserAnswer] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null)

    useEffect(() => {
        async function loadData() {
            try {
                // Load articulation
                const artResponse = await fetch(`/api/articulation?objectId=${objectId}`)
                if (artResponse.ok) {
                    const artData = await artResponse.json()
                    setArticulation(artData)
                }

                // Load or generate AI review
                const reviewResponse = await fetch('/api/ai/review', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ objectId: objectId }),
                })

                if (reviewResponse.ok) {
                    const reviewData = await reviewResponse.json()
                    setAiReview(reviewData)
                }
            } catch (error) {
                console.error('Error loading data:', error)
            } finally {
                setIsLoading(false)
            }
        }

        loadData()
    }, [objectId])

    async function handleSubmitAnswer() {
        if (!userAnswer.trim()) return

        setIsSubmitting(true)
        try {
            const response = await fetch('/api/ai/review', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    objectId: objectId,
                    userAnswer: userAnswer.trim(),
                }),
            })

            if (response.ok) {
                router.push(`/compress/${objectId}`)
            } else {
                setToast({ message: 'Failed to submit answer', type: 'error' })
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

    if (!articulation || !aiReview) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-red-400">Failed to load data</div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-12 px-4">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-100">
                        AI Review
                    </h1>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Left: User's articulation (read-only) */}
                    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-4">
                        <h2 className="text-xl font-semibold text-gray-200 mb-4">Your Articulation</h2>

                        <div className="space-y-3">
                            <div>
                                <p className="text-sm text-gray-400">What it is</p>
                                <p className="text-gray-200">{articulation.whatItIs}</p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-400">Why it exists</p>
                                <p className="text-gray-200">{articulation.whyItExists}</p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-400">How it works</p>
                                <p className="text-gray-200">{articulation.howItWorks}</p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-400">Must stay true</p>
                                <p className="text-gray-200">{articulation.mustStayTrue}</p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-400">How it fails</p>
                                <p className="text-gray-200">{articulation.howItFails}</p>
                            </div>
                        </div>
                    </div>

                    {/* Right: AI feedback and question */}
                    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-6">
                        <h2 className="text-xl font-semibold text-gray-200">Feedback</h2>

                        {aiReview.issues.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-sm text-gray-400">Issues detected:</p>
                                <ul className="list-disc list-inside space-y-1">
                                    {aiReview.issues.map((issue, index) => (
                                        <li key={index} className="text-gray-300">{issue}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="space-y-3">
                            <p className="text-sm text-gray-400">Question:</p>
                            <p className="text-gray-200 font-medium">{aiReview.question}</p>
                        </div>

                        <div className="space-y-3">
                            <label className="block text-sm text-gray-400">
                                Your answer:
                            </label>
                            <textarea
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                                rows={5}
                                placeholder=""
                            />
                        </div>

                        <button
                            onClick={handleSubmitAnswer}
                            disabled={!userAnswer.trim() || isSubmitting}
                            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
                        >
                            {isSubmitting ? 'Submitting...' : 'Continue'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
