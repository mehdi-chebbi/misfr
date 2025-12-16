'use client'

import { useState, useEffect } from 'react'

interface CinemaTabProps {
  onLoadCinema: (params: {
    layer: string
    startDate: Date
    endDate: Date
    cloudPercentage: number
    imagesPerPeriod: number
  }) => void
  isLoading?: boolean
  hasDrawnArea?: boolean
}

export default function CinemaTab({ onLoadCinema, isLoading = false, hasDrawnArea = false }: CinemaTabProps) {
  const [layer, setLayer] = useState<string>('NDVI-L2A')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [cloudPercentage, setCloudPercentage] = useState<number>(20)
  const [imagesPerPeriod, setImagesPerPeriod] = useState<number>(5)

  const dataLayers = [
    { value: 'NDVI-L2A', label: '🌿 NDVI - Vegetation Index', description: 'Monitor plant health and growth' },
    { value: 'NDWI-L2A', label: '💧 NDWI - Water Index', description: 'Detect water bodies and moisture' },
    { value: 'GEOLOGY', label: '⛰️ Geology - Geological Data', description: 'Analyze rock and soil formations' },
    { value: 'LAI_SAVI', label: '🍃 LAI/SAVI - Leaf Area Index', description: 'Measure vegetation density' },
    { value: 'MOISTURE_INDEX', label: '💧 Moisture Index - Soil Moisture', description: 'Track water content in soil' }
  ]

  // Set default date range (last 30 days)
  useEffect(() => {
    const today = new Date()
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
    
    setStartDate(thirtyDaysAgo.toISOString().split('T')[0])
    setEndDate(today.toISOString().split('T')[0])
  }, [])

  const handleLoadCinema = () => {
    if (!startDate || !endDate) {
      alert('Please select start and end dates')
      return
    }

    if (!hasDrawnArea) {
      alert('Please draw an area on map first')
      return
    }

    const start = new Date(startDate)
    const end = new Date(endDate)

    if (start >= end) {
      alert('Start date must be earlier than end date')
      return
    }

    onLoadCinema({
      layer,
      startDate: start,
      endDate: end,
      cloudPercentage,
      imagesPerPeriod
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center space-x-2">
          <span className="text-2xl">🎬</span>
          <span>Time Series Cinema</span>
        </h3>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
              <span>📊</span>
              <span>Data Layer</span>
            </label>
            <select 
              id="cinema-layer-select"
              value={layer}
              onChange={(e) => setLayer(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm"
            >
              {dataLayers.map((layerOption) => (
                <option key={layerOption.value} value={layerOption.value}>
                  {layerOption.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-2 ml-2">
              {dataLayers.find(l => l.value === layer)?.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
                <span>📅</span>
                <span>Start Date</span>
              </label>
              <input
                type="date"
                id="cinema-start-date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
                <span>📅</span>
                <span>End Date</span>
              </label>
              <input
                type="date"
                id="cinema-end-date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
              <span>🎞️</span>
              <span>Number of Periods: <span id="cinema-periods-value" className="text-green-600 font-bold">{imagesPerPeriod}</span></span>
            </label>
            <div className="relative">
              <input
                type="range"
                id="cinema-images-per-period"
                min="3"
                max="10"
                value={imagesPerPeriod}
                className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                onInput={(e) => {
                  setImagesPerPeriod(parseInt(e.currentTarget.value))
                  document.getElementById('cinema-periods-value')!.textContent = e.currentTarget.value
                }}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>3 periods</span>
                <span>10 periods</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2 ml-2">
              The date range will be divided into {imagesPerPeriod} equal periods
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
              <span>☁️</span>
              <span>Cloud Coverage: <span id="cinema-cloud-value" className="text-green-600 font-bold">{cloudPercentage}</span>%</span>
            </label>
            <div className="relative">
              <input
                type="range"
                id="cinema-cloud-percentage"
                min="0"
                max="100"
                value={cloudPercentage}
                className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                onInput={(e) => {
                  setCloudPercentage(parseInt(e.currentTarget.value))
                  document.getElementById('cinema-cloud-value')!.textContent = e.currentTarget.value
                }}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span className="flex items-center space-x-1">
                  <span>☀️</span>
                  <span>Clear</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span>☁️</span>
                  <span>Cloudy</span>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLoadCinema}
            disabled={isLoading || !hasDrawnArea || !startDate || !endDate}
            className={`w-full py-4 px-6 rounded-2xl transition-all duration-300 font-bold shadow-lg hover:shadow-xl transform hover:-translate-y-1 flex items-center justify-center space-x-3 ${
              hasDrawnArea && startDate && endDate && !isLoading
                ? 'nature-button text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Processing Time Series...</span>
              </>
            ) : (
              <>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 16h4m10 0h4" />
                </svg>
                <span>🎬 Generate Time Series</span>
              </>
            )}
          </button>

          {hasDrawnArea && (!startDate || !endDate) && (
            <div className="nature-card rounded-2xl p-5 border-l-4 border-yellow-500">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">Select Date Range</p>
                  <p className="text-sm text-gray-600 mt-1">Choose a start and end date to generate a time series of satellite images.</p>
                </div>
              </div>
            </div>
          )}

          {startDate && endDate && (
            <div className="nature-card rounded-2xl p-5 border-l-4 border-blue-500">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">Time Series Info</p>
                  <p className="text-sm text-gray-600 mt-1">
                    The selected range will be divided into {imagesPerPeriod} periods, showing environmental changes over time.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}