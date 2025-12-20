'use client'

import Image from 'next/image'

interface BaseMapTabProps {
  currentBaseMap: string
  onBaseMapChange: (mapName: string) => void
}

export default function BaseMapTab({
  currentBaseMap,
  onBaseMapChange
}: BaseMapTabProps) {
  const baseMaps = [
    { id: 'OpenStreetMap', name: 'Street Map', preview: '/previews/osm.png', color: 'from-gray-600 to-gray-700' },
    { id: 'Satellite', name: 'Satellite', preview: '/previews/sat.png', color: 'from-blue-600 to-indigo-700' },
    { id: 'Dark', name: 'Dark Mode', preview: '/previews/dark.png', color: 'from-gray-800 to-black' },
    { id: 'Light', name: 'Light Mode', preview: '/previews/light.png', color: 'from-yellow-400 to-orange-400' },
    { id: 'Topographic', name: 'Topographic', preview: '/previews/topo.png', color: 'from-green-700 to-emerald-800' },
    { id: 'OpenStreetMapfrance', name: 'OpenStreetMap France', preview: '/previews/osm fr.png', color: 'from-green-700 to-emerald-800' },
    { id: 'OpenStreetMap_HOT', name: 'OpenStreetMap HOT', preview: '/previews/osm hot.png', color: 'from-green-700 to-emerald-800' },
    { id: 'Stadia_StamenTonerDark', name: 'Stadia Stamen Toner Dark', preview: '/previews/toner dark.png', color: 'from-green-700 to-emerald-800' },
    { id: 'Stadia_StamenWatercoloc', name: 'Stadia Stamen Watercolor', preview: '/previews/watercolor.png', color: 'from-green-700 to-emerald-800' },
    { id: 'Esri_WorldImagery', name: 'Esri World Imagery', preview: '/previews/esri.png', color: 'from-green-700 to-emerald-800' },
    { id: 'S2_Cloudless', name: 'S2 Cloudless', preview: '/previews/s2.png', color: 'from-green-700 to-emerald-800' },
    { id: 'GPW_Population_Density', name: 'GPW Population Density', preview: '/previews/pop.png', color: 'from-green-700 to-emerald-800' },
    { id: 'ESA_WorldCover_2020', name: 'ESA World Cover 2020', preview: '/previews/2020.png', color: 'from-green-700 to-emerald-800' },
    { id: 'ESA_WorldCover_2021', name: 'ESA World Cover 2021', preview: '/previews/2021.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_pH', name: 'Soil Grids pH', preview: '/previews/ph.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_OrganicCarbon', name: 'Soil Grids Organic Carbon', preview: '/previews/carbon.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_Clay', name: 'Soil Grids Clay', preview: '/previews/clay.png', color: 'from-green-700 to-emerald-800' }, 
    { id: 'SoilGrids_Sand', name: 'Soil Grids Sand', preview: '/previews/sand.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_Silt', name: 'Soil Grids Silt', preview: '/previews/silt.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_BulkDensity', name: 'Soil Grids Bulk Density', preview: '/previews/bulk.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_CEC', name: 'Soil Grids CEC', preview: '/previews/cec.png', color: 'from-green-700 to-emerald-800' },
    { id: 'SoilGrids_Nitrogen', name: 'Soil Grids Nitrogen', preview: '/previews/nitrogen.png', color: 'from-green-700 to-emerald-800' },
    { id: 'GEBCO_Latest', name: 'GEBCO Latest', preview: '/previews/latest.png', color: 'from-green-700 to-emerald-800' },
    { id: 'GEBCO_Latest_Flat', name: 'GEBCO Latest Flat', preview: '/previews/flat.png', color: 'from-green-700 to-emerald-800' },
    { id: 'GEBCO_Sub_Ice', name: 'GEBCO Sub Ice', preview: '/previews/sub ice.png', color: 'from-green-700 to-emerald-800' },
    { id: 'GEBCO_2025', name: 'GEBCO 2025', preview: '/previews/2025.png', color: 'from-green-700 to-emerald-800' },
    { id: 'Macrostrat_Geology', name: 'Macrostrat Geology', preview: '/previews/geology.png', color: 'from-green-700 to-emerald-800' },
    { id: 'NASA_Black_Marble_2012', name: 'NASA Black Marble 2012', preview: '/previews/nasa.png', color: 'from-green-700 to-emerald-800' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center space-x-2">
          <span className="text-2xl">🗺️</span>
          <span>Choose Base Map</span>
        </h3>
        
        <div className="overflow-y-auto max-h-96">
          <div className="grid grid-cols-2 gap-4 pr-2">
            {baseMaps.map((map) => (
              <button
                key={map.id}
                onClick={() => onBaseMapChange(map.id)}
                className={`rounded-2xl border-2 transition-all duration-300 text-left group hover:scale-105 shadow-lg hover:shadow-xl transform hover:-translate-y-1 overflow-hidden ${
                  currentBaseMap === map.id
                    ? 'border-green-500 shadow-lg bg-green-50'
                    : 'border-gray-200 hover:border-green-300 hover:shadow-md bg-white/80 backdrop-blur-sm'
                }`}
              >
                <div className="relative h-32 w-full overflow-hidden">
                  <Image
                    src={map.preview}
                    alt={map.name}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                  {currentBaseMap === map.id && (
                    <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <div className="text-sm font-semibold text-gray-900 text-center break-words">{map.name}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}