'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import ArticulationField from '@/components/ArticulationField'
import ValidationErrorDisplay from '@/components/ValidationError'
import { ArticulationData, ValidationError } from '@/lib/types'
import { validateArticulation } from '@/lib/validation'
import { Toast } from '@/components/Toast'

export default function ArticulatePage() {
    const params = useParams()
    const objectId = params.objectId as string
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [errors, setErrors] = useState<ValidationError[]>([])
    const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null)

    const [articulation, setArticulation] = useState<ArticulationData>({
        whatItIs: '',
        whyItExists: '',
        howItWorks: '',
        mustStayTrue: '',
        howItFails: '',
    })

    function updateField(field: keyof ArticulationData, value: string) {
        setArticulation(prev => ({ ...prev, [field]: value }))
        setErrors([]) // Clear errors when user types
    }

    async function handleContinue() {
        // Validate
        const validation = validateArticulation(articulation)
        if (!validation.isValid) {
            setErrors(validation.errors)
            return
        }

        setIsLoading(true)
        try {
            const response = await fetch('/api/articulation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    objectId,
                    articulation,
                }),
            })

            if (response.ok) {
                router.push(`/review/${objectId}`)
            } else {
                const data = await response.json()
                if (data.errors) {
                    setErrors(data.errors)
                } else {
                    setToast({ message: 'Failed to save articulation', type: 'error' })
                }
            }
        } catch (error) {
            console.error('Error:', error)
            setToast({ message: 'An error occurred', type: 'error' })
        } finally {
            setIsLoading(false)
        }
    }

    const allFieldsFilled = Object.values(articulation).every(v => v.trim().length > 0)

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-12 px-4">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <div className="max-w-3xl mx-auto space-y-8">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-100">
                        Articulate
                    </h1>
                </div>

                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-6">
                    <ArticulationField
                        label="What it is"
                        field="whatItIs"
                        value={articulation.whatItIs}
                        onChange={(v) => updateField('whatItIs', v)}
                        maxLength={120}
                    />

                    <ArticulationField
                        label="Why it exists"
                        field="whyItExists"
                        value={articulation.whyItExists}
                        onChange={(v) => updateField('whyItExists', v)}
                        maxLength={120}
                    />

                    <ArticulationField
                        label="How it works"
                        field="howItWorks"
                        value={articulation.howItWorks}
                        onChange={(v) => updateField('howItWorks', v)}
                        maxLength={180}
                    />

                    <ArticulationField
                        label="Must stay true"
                        field="mustStayTrue"
                        value={articulation.mustStayTrue}
                        onChange={(v) => updateField('mustStayTrue', v)}
                        maxLength={120}
                    />

                    <ArticulationField
                        label="How it fails"
                        field="howItFails"
                        value={articulation.howItFails}
                        onChange={(v) => updateField('howItFails', v)}
                        maxLength={120}
                    />

                    <ValidationErrorDisplay errors={errors} />

                    <button
                        onClick={handleContinue}
                        disabled={!allFieldsFilled || isLoading}
                        className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
                    >
                        {isLoading ? 'Saving...' : 'Continue'}
                    </button>
                </div>
            </div>
        </div>
    )
}
