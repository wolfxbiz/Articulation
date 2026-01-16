'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

interface ToastProps {
    message: string
    type?: 'error' | 'success' | 'info'
    onClose: () => void
}

export function Toast({ message, type = 'info', onClose }: ToastProps) {
    useEffect(() => {
        const timer = setTimeout(onClose, 5000)
        return () => clearTimeout(timer)
    }, [onClose])

    const colors = {
        error: 'bg-red-500/10 border-red-500 text-red-500',
        success: 'bg-green-500/10 border-green-500 text-green-500',
        info: 'bg-blue-500/10 border-blue-500 text-blue-500',
    }

    return createPortal(
        <div className="fixed bottom-4 right-4 z-50 animate-slide-up">
            <div className={`border rounded-lg px-4 py-3 shadow-lg backdrop-blur-md ${colors[type]}`}>
                <div className="flex items-center gap-3">
                    <span>{message}</span>
                    <button onClick={onClose} className="hover:opacity-70">
                        ✕
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}
