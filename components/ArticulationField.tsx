'use client'

import { useState } from 'react'
import { containsBannedPhrases, getRemainingChars } from '@/lib/validation'
import { ArticulationData } from '@/lib/types'

interface ArticulationFieldProps {
    label: string
    field: keyof ArticulationData
    value: string
    onChange: (value: string) => void
    maxLength: number
}

export default function ArticulationField({
    label,
    field,
    value,
    onChange,
    maxLength,
}: ArticulationFieldProps) {
    const [focused, setFocused] = useState(false)
    const bannedPhrases = containsBannedPhrases(value)
    const remaining = getRemainingChars(value, field)
    const isOverLimit = remaining < 0

    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-200">
                {label}
            </label>

            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className={`w-full px-4 py-3 bg-gray-800 border rounded-lg resize-none focus:outline-none focus:ring-2 transition-all ${bannedPhrases.length > 0
                        ? 'border-red-500 focus:ring-red-500 underline decoration-red-500 decoration-wavy'
                        : isOverLimit
                            ? 'border-yellow-500 focus:ring-yellow-500'
                            : 'border-gray-700 focus:ring-blue-500'
                    } text-gray-100`}
                rows={3}
                placeholder=""
            />

            <div className="flex justify-between items-start text-xs">
                <div className="space-y-1">
                    {bannedPhrases.length > 0 && (
                        <p className="text-red-400">
                            Vague language detected: {bannedPhrases.join(', ')}
                        </p>
                    )}
                </div>

                <p className={`${isOverLimit ? 'text-yellow-400' : 'text-gray-500'}`}>
                    {remaining} chars remaining
                </p>
            </div>
        </div>
    )
}
