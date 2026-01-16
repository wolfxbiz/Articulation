'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Toast } from '@/components/Toast'


export default function CompressPage() {
    const params = useParams()
    const objectId = params.objectId as string
    const router = useRouter()
    const [step, setStep] = useState<1 | 2>(1)
    const [threeSentence, setThreeSentence] = useState('')
    const [oneSentence, setOneSentence] = useState('')
    const [warning, setWarning] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null)


    async function handleSubmitStep1() {
        if (!threeSentence.trim()) return

        setIsSubmitting(true)
        try {
            const response = await fetch('/api/compress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    objectId,
                    step: 1,
                    content: threeSentence.trim(),
                }),
            })

            if (response.ok) {
                const data = await response.json()
                if (data.warning) {
                    setWarning(data.warning)
                }
                setStep(2)
            } else {
                setToast({ message: 'Failed to save compression', type: 'error' })
            }
        } catch (error) {
            console.error('Error:', error)
            setToast({ message: 'An error occurred', type: 'error' })
        } finally {
            setIsSubmitting(false)
        }
    }

    async function handleSubmitStep2() {
        if (!oneSentence.trim()) return

        setIsSubmitting(true)
        try {
            const response = await fetch('/api/compress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    objectId,
                    step: 2,
                    content: oneSentence.trim(),
                }),
            })

            if (response.ok) {
                const data = await response.json()
                if (data.warning) {
                    setWarning(data.warning)
                }
                router.push(`/reconstruct/${objectId}`)
            } else {
                setToast({ message: 'Failed to save compression', type: 'error' })
            }
        } catch (error) {
            console.error('Error:', error)
            setToast({ message: 'An error occurred', type: 'error' })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-12 px-4">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <div className="max-w-3xl mx-auto space-y-8">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-100">
                        Compression Test
                    </h1>
                    <p className="text-gray-400 mt-2">
                        Step {step} of 2
                    </p>
                </div>

                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-6">
                    {step === 1 ? (
                        <>
                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-gray-200">
                                    Compress your articulation to 3 sentences
                                </label>
                                <textarea
                                    value={threeSentence}
                                    onChange={(e) => setThreeSentence(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    rows={6}
                                    placeholder=""
                                />
                            </div>

                            {warning && (
                                <div className="bg-yellow-900/20 border border-yellow-500 rounded-lg p-4">
                                    <p className="text-yellow-400 text-sm">{warning}</p>
                                </div>
                            )}

                            <button
                                onClick={handleSubmitStep1}
                                disabled={!threeSentence.trim() || isSubmitting}
                                className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
                            >
                                {isSubmitting ? 'Saving...' : 'Continue to Step 2'}
                            </button>
                        </>
                    ) : (
                        <>
                            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4">
                                <p className="text-sm text-gray-400 mb-2">Your 3-sentence compression:</p>
                                <p className="text-gray-200">{threeSentence}</p>
                            </div>

                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-gray-200">
                                    Now compress to 1 sentence
                                </label>
                                <textarea
                                    value={oneSentence}
                                    onChange={(e) => setOneSentence(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    rows={4}
                                    placeholder=""
                                />
                            </div>

                            {warning && (
                                <div className="bg-yellow-900/20 border border-yellow-500 rounded-lg p-4">
                                    <p className="text-yellow-400 text-sm">{warning}</p>
                                </div>
                            )}

                            <button
                                onClick={handleSubmitStep2}
                                disabled={!oneSentence.trim() || isSubmitting}
                                className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
                            >
                                {isSubmitting ? 'Saving...' : 'Complete Compression'}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
