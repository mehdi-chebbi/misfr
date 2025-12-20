'use client'

import { useState } from 'react'

interface StatisticsTabProps {
  onLoadStatistics: (params: {
    geometry: number[][]
    start_date: string
    end_date: string
    indices: string[]
  }) => void
  hasDrawnArea: boolean
  isLoading: boolean
  statisticsData: any
}

export default function StatisticsTab({
  onLoadStatistics,
  hasDrawnArea,
  isLoading,
  statisticsData
}: StatisticsTabProps) {
  const [selectedIndices, setSelectedIndices] = useState<string[]>(['NDVI'])
  const [selectedIndex, setSelectedIndex] = useState<string>('NDVI')
  const [startDate, setStartDate] = useState('2023-06-01')
  const [endDate, setEndDate] = useState('2023-08-31')

  // Available indices with descriptions
const indices = [
  { 
    id: 'NDVI', 
    name: 'Normalized Difference Vegetation Index', 
    description: 'Measures vegetation health and density',
    color: '#22c55e' // green-500
  },
  { 
    id: 'NDWI', 
    name: 'Normalized Difference Water Index', 
    description: 'Detects water bodies and vegetation moisture',
    color: '#3b82f6' // blue-500
  },
  { 
    id: 'EVI', 
    name: 'Enhanced Vegetation Index', 
    description: 'Improved vegetation index with atmospheric correction',
    color: '#10b981' // emerald-500
  },
  { 
    id: 'NDSI', 
    name: 'Normalized Difference Snow Index', 
    description: 'Detects snow cover and snow melt',
    color: '#06b6d4' // cyan-500
  },
  { 
    id: 'NBR', 
    name: 'Normalized Burn Ratio', 
    description: 'Detects burn scars and vegetation stress',
    color: '#f97316' // orange-500
  },
  { 
    id: 'SAVI', 
    name: 'Soil Adjusted Vegetation Index', 
    description: 'Vegetation index adjusted for soil brightness',
    color: '#84cc16' // lime-500
  },
  { 
    id: 'LAI', 
    name: 'Leaf Area Index', 
    description: 'One-sided green leaf area per unit ground surface area',
    color: '#8b5cf6' // violet-500
  },

  // — NEW INDICES
  { 
    id: 'OSAVI', 
    name: 'Optimized Soil Adjusted Vegetation Index',
    description: 'Reduced soil influence index',
    color: '#a3e635' // lime-400
  },
  { 
    id: 'NDRE', 
    name: 'Normalized Difference Red Edge Index',
    description: 'Sensitive to chlorophyll and plant stress',
    color: '#059669' // teal-600
  },
  { 
    id: 'NDBI', 
    name: 'Normalized Difference Built-Up Index',
    description: 'Detects urban and built areas',
    color: '#f87171' // red-400
  },
  { 
    id: 'BSI', 
    name: 'Bare Soil Index',
    description: 'Highlights bare and sparsely vegetated soil',
    color: '#fbbf24' // amber-400
  },
  { 
    id: 'TRUE_COLOR', 
    name: 'True Color Composite',
    description: 'Visual natural color view (RGB)',
    color: '#e5e7eb' // gray-200
  },
  { 
    id: 'FALSE_COLOR', 
    name: 'False Color Composite',
    description: 'False color highlighting vegetation',
    color: '#9333ea' // purple-600
  },
  { 
    id: 'FALSE_COLOR_URBAN', 
    name: 'False Color (Urban)',
    description: 'False color emphasizing built-up areas',
    color: '#ef4444' // red-500
  },
  { 
    id: 'EVI-CUSTOM', 
    name: 'Enhanced Vegetation Index (Custom)',
    description: 'User-defined variation of EVI',
    color: '#0ea5e9' // sky-500
  },
  { 
    id: 'SAVI-CUSTOM', 
    name: 'Soil Adjusted Vegetation Index (Custom)',
    description: 'User-defined SAVI variant',
    color: '#84cc16' // lime-500
  },
  { 
    id: 'NDWIIII', 
    name: 'NDWI (Alternate Water Index)',
    description: 'Alternative water content index',
    color: '#3b82f6' // blue-500
  },
  { 
    id: 'FARPAR', 
    name: 'FAPAR (Absorbed PAR)',
    description: 'Fraction of absorbed photosynthetically active radiation',
    color: '#16a34a' // green-600
  },
  { 
    id: 'NBR_RAW', 
    name: 'Raw Normalized Burn Ratio',
    description: 'Unprocessed burn ratio output',
    color: '#f97316' // orange-500
  },
  { 
    id: 'DEFORESTATION', 
    name: 'Deforestation Indicator',
    description: 'Forest loss/change detection metric',
    color: '#991b1b' // red-900
  }
]
  const handleIndexChange = (indexId: string) => {
    setSelectedIndex(indexId)
  }


  const handleLoadStatistics = () => {
    if (!hasDrawnArea) {
      alert('Please draw a polygon, rectangle, or circle on the map first')
      return
    }

    if (!startDate || !endDate) {
      alert('Please select both start and end dates')
      console.log('Date validation failed:', { startDate, endDate })
      return
    }

    if (!selectedIndex) {
      alert('Please select an index')
      return
    }

    // Get the drawn geometry from the map
    const mapCore = (window as any).mapCore
    if (!mapCore || !mapCore.getDrawnBounds) {
      alert('Unable to get map geometry. Please try drawing again.')
      return
    }

    const bounds = mapCore.getDrawnBounds()
    if (!bounds) {
      alert('No area drawn. Please draw an area on the map first.')
      return
    }

    // Convert bounds to polygon coordinates
    const sw = bounds.getSouthWest()
    const ne = bounds.getNorthEast()
    const geometry = [
      [sw.lng, sw.lat],
      [ne.lng, sw.lat],
      [ne.lng, ne.lat],
      [sw.lng, ne.lat],
      [sw.lng, sw.lat]
    ]

    const requestData = {
      geometry,
      start_date: startDate,
      end_date: endDate,
      indices: [selectedIndex]  // Send single index as array
    }

    console.log('Sending request data:', requestData)
    console.log('Start date type:', typeof startDate, 'End date type:', typeof endDate)

    onLoadStatistics(requestData)
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center space-x-2">
          <span>Statistical Analysis</span>
        </h3>
        
        <div className="space-y-3">
          {/* Indices Selection */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
              <span>Select Index</span>
            </label>
            <select 
              value={selectedIndex}
              onChange={(e) => handleIndexChange(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm text-sm"
            >
              {indices.map((index) => (
                <option key={index.id} value={index.id}>
                  {index.id} - {index.name}
                </option>
              ))}
            </select>
            
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
                <span>Start Date</span>
              </label>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-2">
                <span>End Date</span>
              </label>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/80 backdrop-blur-sm text-sm"
              />
            </div>
          </div>

         

          {/* Submit Button */}
          <button
            onClick={handleLoadStatistics}
            disabled={!hasDrawnArea || !startDate || !endDate || !selectedIndex || isLoading}
            className={`w-full py-2 px-4 rounded-lg transition-all duration-300 font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 flex items-center justify-center space-x-2 text-sm ${
              hasDrawnArea && startDate && endDate && selectedIndex && !isLoading
                ? 'nature-button text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Processing...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span> Generate Time Series</span>
              </>
            )}
          </button>

          {/* Status Messages */}
       

          {hasDrawnArea && !startDate && !endDate && (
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
                  <p className="text-xs text-gray-600 mt-1">Choose start and end dates to define the time period for analysis.</p>
                </div>
              </div>
            </div>
          )}

          {hasDrawnArea && startDate && endDate && !selectedIndex && (
            <div className="nature-card rounded-lg p-3 border-l-4 border-purple-500">
              <div className="flex items-center space-x-2">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">Select Indices</p>
                  <p className="text-xs text-gray-600 mt-1">Choose one or more spectral indices to analyze for your selected area and time period.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}