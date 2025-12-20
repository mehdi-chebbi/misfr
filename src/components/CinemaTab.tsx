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
  { value: 'NDVI-L2A', label: 'NDVI - Vegetation Index', description: 'Monitor plant health and growth' },
  { value: 'NDWI-L2A', label: 'NDWI - Water Index', description: 'Detect water bodies and moisture' },
  { value: 'GEOLOGY', label: 'Geology - Geological Data', description: 'Analyze rock and soil formations' },
  { value: 'LAI_SAVI', label: 'LAI/SAVI - Leaf Area Index', description: 'Measure vegetation density' },
  { value: 'MOISTURE_INDEX', label: 'Moisture Index - Soil Moisture', description: 'Track water content in soil' },

  { value: 'TRUE_COLOR', label: 'True Color - Natural View', description: 'Visualize the Earth as seen by the human eye' },
  { value: 'FALSE_COLOR', label: 'False Color - Vegetation Highlight', description: 'Enhance vegetation visibility and health' },
  { value: 'FALSE_COLOR_URBAN', label: 'False Color (Urban)', description: 'Emphasize built-up and urban areas' },

  { value: 'EVI-CUSTOM', label: 'EVI - Enhanced Vegetation Index', description: 'Improve vegetation analysis in dense areas' },
  { value: 'SAVI-CUSTOM', label: 'SAVI - Soil Adjusted Vegetation Index', description: 'Reduce soil brightness effects on vegetation' },
  { value: 'OSAVI', label: 'OSAVI - Optimized SAVI', description: 'Optimize vegetation detection over sparse cover' },
  { value: 'NDRE', label: 'NDRE - Red Edge Index', description: 'Detect vegetation stress and chlorophyll content' },

  { value: 'FARPAR', label: 'FAPAR - Photosynthetically Active Radiation', description: 'Estimate plant energy absorption for photosynthesis' },
  { value: 'NDWIIII', label: 'NDWI - Water Content Index', description: 'Assess vegetation and surface water content' },

  { value: 'NDBI', label: 'NDBI - Built-Up Index', description: 'Identify urban and developed areas' },
  { value: 'BSI', label: 'BSI - Bare Soil Index', description: 'Detect exposed and sparsely vegetated soils' },

  { value: 'NBR_RAW', label: 'NBR - Burn Ratio', description: 'Assess burned areas and fire impact' },
  { value: 'DEFORESTATION', label: 'Deforestation - Forest Loss', description: 'Detect forest cover change over time' },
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
    <div className="space-y-3">
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center space-x-2">
          <span>Time Series Cinema</span>
        </h3>
        
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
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

          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
                <span>Start Date</span>
              </label>
              <input
                type="date"
                id="cinema-start-date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
                <span>End Date</span>
              </label>
              <input
                type="date"
                id="cinema-end-date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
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
        
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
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
                  <span>Clear</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span>Cloudy</span>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLoadCinema}
            disabled={isLoading || !hasDrawnArea || !startDate || !endDate}
            className={`w-full py-2 px-4 rounded-lg transition-all duration-300 font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 flex items-center justify-center space-x-2 text-sm ${
              hasDrawnArea && startDate && endDate && !isLoading
                ? 'nature-button text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Processing Time Series...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 16h4m10 0h4" />
                </svg>
                <span> Generate Time Series</span>
              </>
            )}
          </button>

          {hasDrawnArea && (!startDate || !endDate) && (
            <div className="nature-card rounded-lg p-3 border-l-4 border-yellow-500">
              <div className="flex items-center space-x-2">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">Select Date Range</p>
                  <p className="text-xs text-gray-600 mt-1">Choose a start and end date to generate a time series of satellite images.</p>
                </div>
              </div>
            </div>
          )}

          
        </div>
      </div>
    </div>
  )
}