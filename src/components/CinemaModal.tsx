'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface CinemaModalProps {
  isOpen: boolean
  onClose: () => void
  images: Array<{
    url: string
    date: string
    period: number
  }>
  layer: string
  locationName?: string
}

export default function CinemaModal({
  isOpen,
  onClose,
  images,
  layer,
  locationName = "Selected Area"
}: CinemaModalProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const modalRef = useRef<HTMLDivElement>(null)

  if (!isOpen) return null

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    } else if (e.key === 'ArrowLeft') {
      setCurrentImageIndex(prev => Math.max(0, prev - 1))
    } else if (e.key === 'ArrowRight') {
      setCurrentImageIndex(prev => Math.min(images.length - 1, prev + 1))
    }
  }

  // Auto-cycling logic for motion (no loop)
  useEffect(() => {
    if (!isPlaying || images.length === 0) return

    const interval = setInterval(() => {
      setCurrentImageIndex(prev => {
        if (prev >= images.length - 1) {
          setIsPlaying(false) // Stop playing when reaching the end
          return prev
        }
        return prev + 1
      })
    }, 1500) // Change image every 1.5 seconds

    return () => clearInterval(interval)
  }, [isPlaying, images.length])

  const toggleMotion = () => {
    if (isPlaying) {
      setIsPlaying(false)
    } else {
      setIsPlaying(true)
      if (currentImageIndex >= images.length - 1) {
        setCurrentImageIndex(0) // Reset to beginning if at the end
      }
    }
  }

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[9999] p-4 pt-20"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose()
          }
        }}
        onKeyDown={handleKeyDown}
        tabIndex={0}
      >
        <motion.div
          ref={modalRef}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="bg-white rounded-xl shadow-2xl max-w-[95vw] w-full max-h-[85vh] flex flex-col overflow-hidden"
          style={{ height: '85vh' }}
        >
          {/* Header */}
          <div className="bg-white border-b p-2 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                  <span className="text-sm">🎬</span>
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-800">Time Series Cinema</h2>
                  <p className="text-xs text-gray-600">
                    {layer.replace('-L2A', '').replace('_', ' ')} • {locationName}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-1">
                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="text-gray-600 hover:bg-gray-100 p-1 rounded-md transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Main Content - Only Single Image View */}
          <div className="flex-1 overflow-hidden p-2 flex flex-col">
            <div className="flex-1 flex flex-col">
              <div className="flex-1 flex items-center justify-center">
                <div className="bg-gray-100 rounded-lg overflow-auto shadow-lg border border-gray-200 w-full h-full flex items-center justify-center">
                  <div className="flex items-center justify-center p-2">
                    <div className="relative" style={{ width: '400px', height: '400px' }}>
                      <img
                        src={images[currentImageIndex].url}
                        alt={`Time series image ${currentImageIndex + 1}`}
                        className="w-full h-full object-contain transition-opacity duration-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Playback Control Bar */}
              <div className="bg-white border-t border-gray-200 p-4 flex-shrink-0">
                <div className="flex items-center space-x-4">
                  {/* Play/Pause Button */}
                  <button
                    onClick={toggleMotion}
                    className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                      isPlaying 
                        ? 'bg-purple-600 text-white hover:bg-purple-700' 
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    title={isPlaying ? 'Pause' : 'Play'}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {isPlaying ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      )}
                    </svg>
                  </button>

                  {/* Date Display */}
                  <div className="flex-1 text-center">
                    <div className="text-sm font-semibold text-gray-800">
                      {images[currentImageIndex].date}
                    </div>
                    <div className="text-xs text-gray-600">
                      Period {currentImageIndex + 1} of {images.length}
                    </div>
                  </div>

                  {/* Progress Dots */}
                  <div className="flex items-center space-x-1">
                    {[...Array(images.length)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-2 h-2 rounded-full transition-colors cursor-pointer ${
                          i === currentImageIndex 
                            ? 'bg-purple-600' 
                            : 'bg-gray-300 hover:bg-gray-400'
                        }`}
                        onClick={() => {
                          setCurrentImageIndex(i)
                          setIsPlaying(false) // Stop playing when manually selecting
                        }}
                        title={`Period ${i + 1}: ${images[i].date}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Segmented Timeline */}
                <div className="mt-3">
                  <div className="bg-gray-100 rounded-full p-1 flex items-center space-x-1 overflow-x-auto scrollbar-hide">
                    {/* Left Arrow */}
                    <button
                      onClick={() => {
                        const newIndex = Math.max(0, currentImageIndex - 1)
                        setCurrentImageIndex(newIndex)
                        setIsPlaying(false) // Stop playing when manually navigating
                      }}
                      disabled={currentImageIndex === 0}
                      className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    {/* Timeline Segments */}
                    <div className="flex-1 flex items-center justify-between space-x-1 px-1">
                      {images.map((image, index) => {
                        const isActive = index === currentImageIndex
                        return (
                          <button
                            key={index}
                            onClick={() => {
                              setCurrentImageIndex(index)
                              setIsPlaying(false) // Stop playing when manually selecting
                            }}
                            className={`flex-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 whitespace-nowrap ${
                              isActive
                                ? 'bg-purple-600 text-white shadow-md'
                                : 'bg-transparent text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {image.date}
                          </button>
                        )
                      })}
                    </div>

                    {/* Right Arrow */}
                    <button
                      onClick={() => {
                        const newIndex = Math.min(images.length - 1, currentImageIndex + 1)
                        setCurrentImageIndex(newIndex)
                        setIsPlaying(false) // Stop playing when manually navigating
                      }}
                      disabled={currentImageIndex === images.length - 1}
                      className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}