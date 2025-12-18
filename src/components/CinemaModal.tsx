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
  const [selectedImage, setSelectedImage] = useState<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const modalRef = useRef<HTMLDivElement>(null)

  if (!isOpen) return null

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    } else if (e.key === 'ArrowLeft' && selectedImage !== null) {
      setSelectedImage(Math.max(0, selectedImage - 1))
    } else if (e.key === 'ArrowRight' && selectedImage !== null) {
      setSelectedImage(Math.min(images.length - 1, selectedImage + 1))
    }
  }

  // Auto-cycling logic for motion
  useEffect(() => {
    if (!isPlaying || images.length === 0) return

    const interval = setInterval(() => {
      setCurrentImageIndex(prev => (prev + 1) % images.length)
    }, 1500) // Change image every 1.5 seconds

    return () => clearInterval(interval)
  }, [isPlaying, images.length])

  const toggleMotion = () => {
    if (isPlaying) {
      setIsPlaying(false)
      setSelectedImage(null)
    } else {
      setIsPlaying(true)
      setSelectedImage(0)
      setCurrentImageIndex(0)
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
                {/* Period Info - Only show when in single image view */}
                {(selectedImage !== null || isPlaying) && (
                  <div className="text-center mr-2">
                    <h3 className="text-sm font-semibold text-gray-800">
                      {isPlaying ? `Period ${currentImageIndex + 1} of ${images.length}` : `Period ${selectedImage! + 1} of ${images.length}`}
                    </h3>
                    <p className="text-xs text-gray-600">
                      {isPlaying ? images[currentImageIndex].date : images[selectedImage!].date}
                    </p>
                    {isPlaying && (
                      <div className="flex items-center justify-center mt-1 space-x-1">
                        {[...Array(images.length)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-1.5 h-1.5 rounded-full transition-colors ${
                              i === currentImageIndex ? 'bg-purple-600' : 'bg-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Motion Button */}
                <button
                  onClick={toggleMotion}
                  className={`flex items-center space-x-1 px-2 py-1 rounded-md transition-colors ${
                    isPlaying 
                      ? 'bg-purple-600 text-white hover:bg-purple-700' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  title={isPlaying ? 'Stop Motion' : 'Start Motion'}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {isPlaying ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    )}
                  </svg>
                  <span className="text-xs font-medium">
                    {isPlaying ? 'Stop' : 'Motion'}
                  </span>
                </button>

                {/* Back to Grid Button - Only show when in single image view */}
                {(selectedImage !== null || isPlaying) && (
                  <button
                    onClick={() => {
                      setSelectedImage(null)
                      setIsPlaying(false)
                    }}
                    className="flex items-center space-x-1 text-gray-600 hover:text-gray-800 transition-colors px-2 py-1 rounded-md hover:bg-gray-100"
                    title="Back to Grid"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    <span className="text-xs font-medium">Back</span>
                  </button>
                )}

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

          {/* Main Content */}
          <div className="flex-1 overflow-hidden p-2">
            {selectedImage !== null || isPlaying ? (
              /* Single Image View */
              <div className="h-full flex items-center justify-center">
                <div className="bg-gray-100 rounded-lg overflow-auto shadow-lg border border-gray-200 w-full h-full flex items-center justify-center">
                  <div className="w-full h-full flex items-center justify-center p-2">
                    <img
                      src={isPlaying ? images[currentImageIndex].url : images[selectedImage!].url}
                      alt={`Time series image ${isPlaying ? currentImageIndex + 1 : selectedImage! + 1}`}
                      className="max-w-full max-h-full object-contain transition-opacity duration-300"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Grid View */
              <div className="h-full flex flex-col">
                <div className="text-center mb-2 flex-shrink-0">
                  <h3 className="text-base font-semibold text-gray-800">
                    {images.length} Time Periods
                  </h3>
                  <p className="text-xs text-gray-600">
                    Click any image to view in detail • Use arrow keys to navigate
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto cinema-scrollbar">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-2">
                    {images.map((image, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="cursor-pointer group"
                        onClick={() => setSelectedImage(index)}
                      >
                        <div className="relative overflow-hidden rounded-lg border-2 border-gray-200 hover:border-purple-400 transition-all duration-300 shadow-md hover:shadow-xl">
                          <div className="aspect-square bg-gray-100">
                            <img
                              src={image.url}
                              alt={`Time series period ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <div className="absolute bottom-0 left-0 right-0 p-2 text-white">
                              <div className="text-xs font-semibold">Period {index + 1}</div>
                              <div className="text-xs">{image.date}</div>
                            </div>
                          </div>
                          <div className="absolute top-2 left-2 bg-purple-600 text-white text-xs px-2 py-1 rounded-full">
                            {index + 1}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}