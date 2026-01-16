'use client'

import { ValidationError } from '@/lib/types'

interface ValidationErrorProps {
    errors: ValidationError[]
}

export default function ValidationErrorDisplay({ errors }: ValidationErrorProps) {
    if (errors.length === 0) return null

    return (
        <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 space-y-2">
            <h3 className="text-red-400 font-medium">Cannot proceed:</h3>
            <ul className="space-y-1">
                {errors.map((error, index) => (
                    <li key={index} className="text-sm text-red-300">
                        <span className="font-medium">{error.field}:</span> {error.message}
                    </li>
                ))}
            </ul>
        </div>
    )
}
