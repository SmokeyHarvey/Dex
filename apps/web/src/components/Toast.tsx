'use client'
import { useEffect } from 'react'

export default function Toast({ message, type, onClose }: any) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [onClose])

  const colors =
    type === 'success'
      ? 'bg-green-600'
      : type === 'error'
      ? 'bg-red-600'
      : 'bg-zinc-700'

  return (
    <div
      className={`${colors} fixed bottom-5 right-5 px-4 py-2 rounded-md shadow-lg text-white text-sm animate-fadeIn z-50`}
    >
      {message}
    </div>
  )
}
