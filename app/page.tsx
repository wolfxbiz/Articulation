'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const [title, setTitle] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  async function handleBegin() {
    if (!title.trim()) return

    setIsLoading(true)
    try {
      const response = await fetch('/api/object', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() }),
      })

      if (response.ok) {
        const data = await response.json()
        router.push(`/articulate/${data.objectId}`)
      } else {
        alert('Failed to create object')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-gray-100">
            Articulation Tool
          </h1>
          <p className="text-gray-400 text-lg">
            Force structured thinking through articulation
          </p>
        </div>

        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              What do you want to articulate?
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleBegin()}
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder=""
              disabled={isLoading}
            />
          </div>

          <button
            onClick={handleBegin}
            disabled={!title.trim() || isLoading}
            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
          >
            {isLoading ? 'Creating...' : 'Begin articulation'}
          </button>
        </div>

        <div className="text-center text-sm text-gray-500">
          No examples. No guidance. Just articulate.
        </div>
      </div>
    </div>
  )
}
