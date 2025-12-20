'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet-draw'
import html2canvas from 'html2canvas'
import shp from 'shpjs'

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

interface MapCoreProps {
  className?: string
  currentBaseMap: string
  onBaseMapChange: (mapName: string) => void
  onDrawComplete: (bounds: L.LatLngBounds, layerType: 'polygon' | 'rectangle' | 'circle') => void
  onStatusUpdate: (status: string) => void
  onDrawCreated?: () => void
  onDrawCleared?: () => void
}

export default function MapCore({ 
  className = '', 
  currentBaseMap, 
  onBaseMapChange, 
  onDrawComplete, 
  onStatusUpdate,
  onDrawCreated,
  onDrawCleared
}: MapCoreProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null)
  const baseMaps = useRef<{ [key: string]: L.TileLayer }>({})

  // Initialize base maps
  useEffect(() => {
    baseMaps.current = {
      'NDVI': L.tileLayer.wms('https://sh.dataspace.copernicus.eu/ogc/wms/2e44e6fc-1f1c-4258-bd09-8a15c317f604', {
        layers: 'NDVI-L2A',
        format: 'image/png',
        transparent: true,
        attribution: 'Copernicus Data Space Ecosystem',
        version: '1.3.0',
        crs: L.CRS.EPSG3857,
        crossOrigin: true,
      }),
      'OpenStreetMap': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        crossOrigin: true,
      }),
      'Satellite': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles © Esri',
        crossOrigin: true,
      }),
      'Dark': L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png', {
        attribution: '© CARTO',
        crossOrigin: true,
      }),
      'Light': L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', {
        attribution: '© CARTO',
        crossOrigin: true,
      }),
      'Topographic': L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenTopoMap contributors',
        crossOrigin: true,
      }),
      'OpenStreetMapfrance': L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap ',
        crossOrigin: true,
      }),
      'OpenStreetMap_HOT': L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        crossOrigin: true,
      }),
      'Stadia_StamenTonerDark': L.tileLayer('https://tiles.stadiamaps.com/tiles/stamen_toner_dark/{z}/{x}/{y}{r}.png', {
        attribution: '© Stadia Stamen Toner Dark',
        crossOrigin: true,
      }),
      'Stadia_StamenWatercoloc': L.tileLayer('https://tiles.stadiamaps.com/tiles/stamen_watercolor/{z}/{x}/{y}.png', {
        attribution: '©  Stadia Stamen Watercolor',
        crossOrigin: true,
      }),
   'Esri_WorldImagery': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: '© Esri',
  crossOrigin: true,
}),
'S2_Cloudless': L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg', {
  attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless - https://s2maps.eu</a> by <a href="https://eox.at">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2024)',
  crossOrigin: true,
}),
'GPW_Population_Density': L.tileLayer(
  'https://earth.gov/ghgcenter/api/raster/collections/sedac-popdensity-yeargrid5yr-v4.11/items/sedac-popdensity-yeargrid5yr-v4.11-gpw_v4_population_density_rev11_2020_30_sec_2020/tiles/WebMercatorQuad/{z}/{x}/{y}@1x?assets=population-density&colormap_name=rainbow&rescale=0,1000',
  {
    attribution: '© NASA SEDAC',
    crossOrigin: true,
  }
),
'ESA_WorldCover_2020': L.tileLayer.wms('https://services.terrascope.be/wms/v2', {
  layers: 'WORLDCOVER_2020_MAP',
  format: 'image/png',
  attribution: '© ESA WorldCover 2020',
  crossOrigin: true,
}),
'ESA_WorldCover_2021': L.tileLayer.wms('https://services.terrascope.be/wms/v2', {
  layers: 'WORLDCOVER_2021_MAP',
  format: 'image/png',
  attribution: '© ESA WorldCover 2021',
  crossOrigin: true,
}),
'SoilGrids_pH': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/phh2o.map', {
  layers: 'phh2o_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_OrganicCarbon': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/soc.map', {
  layers: 'soc_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_Clay': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/clay.map', {
  layers: 'clay_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_Sand': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/sand.map', {
  layers: 'sand_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_Silt': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/silt.map', {
  layers: 'silt_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_BulkDensity': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/bdod.map', {
  layers: 'bdod_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_CEC': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/cec.map', {
  layers: 'cec_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'SoilGrids_Nitrogen': L.tileLayer.wms('https://maps.isric.org/mapserv?map=/map/nitrogen.map', {
  layers: 'nitrogen_0-5cm_mean',
  format: 'image/png',
  attribution: '© ISRIC SoilGrids',
  crossOrigin: true,
}),
'GEBCO_Latest': L.tileLayer.wms('https://wms.gebco.net/mapserv', {
  layers: 'gebco_latest',
  format: 'image/jpeg',
  attribution: '© GEBCO',
  crossOrigin: true,
}),
'GEBCO_Latest_Flat': L.tileLayer.wms('https://wms.gebco.net/mapserv', {
  layers: 'gebco_latest_2',
  format: 'image/jpeg',
  attribution: '© GEBCO',
  crossOrigin: true,
}),
'GEBCO_Sub_Ice': L.tileLayer.wms('https://wms.gebco.net/mapserv', {
  layers: 'gebco_latest_sub_ice_topo',
  format: 'image/jpeg',
  attribution: '© GEBCO',
  crossOrigin: true,
}),
'GEBCO_2025': L.tileLayer.wms('https://wms.gebco.net/2025/mapserv', {
  layers: 'gebco_2025_2',
  format: 'image/jpeg',
  attribution: '© GEBCO 2025',
  crossOrigin: true,
}),
 'Macrostrat_Geology': L.tileLayer('https://tiles.macrostrat.org/carto/{z}/{x}/{y}.png', {
  attribution: '© Macrostrat - CC BY 4.0',
  crossOrigin: true,
  maxZoom: 9,
}), 

'NASA_Black_Marble_2012': L.tileLayer('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2012-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png', {
  attribution: '© NASA Black Marble',
  crossOrigin: true,
  maxZoom: 8,
}),
   

    }
  }, [])

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    console.log('Initializing map...')
    
    // Initialize map
    const map = L.map(mapRef.current, {
      center: [31.76299759769429, 9.7998046875], // Center on Africa
      zoom: 5,
      zoomControl: false,
    })

    console.log('Map created:', map)

    mapInstanceRef.current = map

    // Add initial base layer
    const initialLayer = baseMaps.current[currentBaseMap]
    if (initialLayer) {
      initialLayer.addTo(map)
      console.log('Base layer added:', currentBaseMap)
    }

    // Add zoom control (hidden - we'll use custom buttons)
    // L.control.zoom({ position: 'topright' }).addTo(map)
    console.log('Zoom control hidden (using custom buttons)')

    // Initialize drawing layer
    drawnItemsRef.current = new L.FeatureGroup()
    map.addLayer(drawnItemsRef.current)
    console.log('Drawing layer initialized')

    // Add draw control (hidden - we'll use custom buttons)
    try {
      const drawControl = new L.Control.Draw({
        position: 'topright',
        edit: { featureGroup: drawnItemsRef.current },
        draw: {
          polygon: false, // Hide all default drawing tools
          rectangle: false,
          circle: false,
          marker: false,
          polyline: false,
          circlemarker: false,
        },
      })
      
      // Don't add the control to map - we'll use custom buttons
      console.log('Draw control created but hidden (using custom buttons)')
    } catch (error) {
      console.error('Error creating draw control:', error)
    }

    // Add scale control
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map)

    // Handle draw events
    map.on(L.Draw.Event.CREATED, (e: any) => {
      console.log('Draw event created:', e)
      const layer = e.layer
      if (drawnItemsRef.current) {
        drawnItemsRef.current.clearLayers()
        drawnItemsRef.current.addLayer(layer)
        
        let layerType: 'polygon' | 'rectangle' | 'circle' = 'polygon'
        if (layer instanceof L.Polygon) {
          layerType = 'polygon'
        } else if (layer instanceof L.Rectangle) {
          layerType = 'rectangle'
        } else if (layer instanceof L.Circle) {
          layerType = 'circle'
        }
        
        const bounds = layer.getBounds()
        map.fitBounds(bounds)
        onDrawComplete(bounds, layerType)
        onDrawCreated?.()
        console.log(`${layerType} drawn, bounds:`, bounds)
      }
    })

    // Handle edit events
    map.on(L.Draw.Event.EDITED, (e: any) => {
      console.log('Draw event edited:', e)
      const layers = e.layers
      layers.eachLayer((layer: any) => {
        if (layer instanceof L.Polygon || layer instanceof L.Rectangle || layer instanceof L.Circle) {
          const bounds = layer.getBounds()
          console.log('Shape edited, new bounds:', bounds)
        }
      })
    })

    // Handle delete events
    map.on(L.Draw.Event.DELETED, (e: any) => {
      console.log('Draw event deleted:', e)
      onDrawCleared?.()
    })

    // Mouse move and zoom events for status
    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      onStatusUpdate(`${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)} | z ${map.getZoom()}`)
    })

    map.on('zoomend', () => {
      const center = map.getCenter()
      onStatusUpdate(`${center.lat.toFixed(5)}, ${center.lng.toFixed(5)} | z ${map.getZoom()}`)
    })

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  // Handle base map change
  useEffect(() => {
    if (!mapInstanceRef.current || !baseMaps.current[currentBaseMap]) return

    // Remove current base layer
    mapInstanceRef.current.eachLayer((layer) => {
      if (layer instanceof L.TileLayer && Object.values(baseMaps.current).includes(layer)) {
        mapInstanceRef.current?.removeLayer(layer)
      }
    })

    // Add new base layer
    baseMaps.current[currentBaseMap].addTo(mapInstanceRef.current)
  }, [currentBaseMap])

  // Drawing control functions
  const enablePolygonDrawing = () => {
    if (mapInstanceRef.current) {
      const drawControl = new (L.Draw as any).Polygon(mapInstanceRef.current, {
        shapeOptions: {
          color: '#3b82f6',
          weight: 2,
          fillOpacity: 0.2
        }
      })
      drawControl.enable()
    }
  }

  const enableRectangleDrawing = () => {
    if (mapInstanceRef.current) {
      const drawControl = new (L.Draw as any).Rectangle(mapInstanceRef.current, {
        shapeOptions: {
          color: '#3b82f6',
          weight: 2,
          fillOpacity: 0.2
        }
      })
      drawControl.enable()
    }
  }

  const clearAllDrawings = () => {
    if (drawnItemsRef.current) {
      drawnItemsRef.current.clearLayers()
      onDrawCleared?.()
      console.log('All drawings cleared')
    }
  }

  const addImageOverlay = (imageUrl: string, bounds: L.LatLngBounds) => {
    if (mapInstanceRef.current) {
      const imageOverlay = L.imageOverlay(imageUrl, bounds, {
        opacity: 1,
        crossOrigin: true,
      })
      imageOverlay.addTo(mapInstanceRef.current)
    }
  }

  const getDrawnBounds = (): L.LatLngBounds | null => {
    if (drawnItemsRef.current) {
      const layers = drawnItemsRef.current.getLayers()
      if (layers.length > 0) {
        const layer = layers[0] as any
        if (layer.getBounds) {
          return layer.getBounds()
        }
      }
    }
    return null
  }

  // Download map as image
  const downloadMapImage = async () => {
    if (!mapInstanceRef.current) return

    try {
      // Get the map container
      const mapContainer = mapInstanceRef.current.getContainer()
      
      // Temporarily hide controls we don't want in the screenshot
      const controlsToHide = mapContainer.querySelectorAll('.leaflet-control-container, .download-button')
      controlsToHide.forEach(control => {
        (control as HTMLElement).style.display = 'none'
      })

      // Temporarily hide drawn shapes (polygons, rectangles, circles) but keep WMS layers
      const drawnShapes = mapContainer.querySelectorAll('.leaflet-pane.leaflet-overlay-pane svg path, .leaflet-pane.leaflet-overlay-pane g, .leaflet-draw-layer svg, .leaflet-draw-layer g, .leaflet-marker-icon')
      drawnShapes.forEach(shape => {
        (shape as HTMLElement).style.display = 'none'
      })

      // Wait a bit for any pending renders
      await new Promise(resolve => setTimeout(resolve, 100))

      // Use html2canvas to capture the map
      const canvas = await html2canvas(mapContainer, {
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: mapContainer.offsetWidth,
        height: mapContainer.offsetHeight
      })

      // Restore the hidden controls and shapes
      controlsToHide.forEach(control => {
        (control as HTMLElement).style.display = ''
      })
      drawnShapes.forEach(shape => {
        (shape as HTMLElement).style.display = ''
      })

      // Convert canvas to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          // Create download link
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `misfr-map-${new Date().toISOString().split('T')[0]}.png`
          link.style.display = 'none'
          
          // Trigger download
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          
          // Clean up
          URL.revokeObjectURL(url)
        }
      }, 'image/png')

    } catch (error) {
      console.error('Error downloading map image:', error)
      
      // Fallback to browser screenshot instructions
      alert('Unable to capture map automatically. Please use your browser\'s screenshot function:\n\n' +
            '• Chrome/Edge: Ctrl+Shift+S\n' +
            '• Firefox: Right-click → "Take Screenshot"\n' +
            '• Safari: Cmd+Shift+4\n\n' +
            'Or press Print Screen and paste into an image editor.')
    }
  }

  // Download WMS layer as TIFF
  const downloadTiffImage = async () => {
    if (!mapInstanceRef.current) return

    try {
      // Get current drawn bounds
      const bounds = getDrawnBounds()
      if (!bounds) {
        alert('Please draw a polygon, rectangle, or circle on map first')
        return
      }

      // Get the current WMS layer URL from image overlays
      const mapContainer = mapInstanceRef.current.getContainer()
      const imageOverlays = mapContainer.querySelectorAll('.leaflet-image-layer')
      
      if (imageOverlays.length === 0) {
        alert('Please load satellite data first by selecting a layer and clicking "Load Satellite Data"')
        return
      }

      // Find WMS image URL
      let wmsUrl = ''
      imageOverlays.forEach((overlay) => {
        const img = overlay as HTMLImageElement
        if (img.src && img.src.includes('copernicus.eu')) {
          wmsUrl = img.src
        }
      })

      if (!wmsUrl) {
        alert('No satellite data found. Please load satellite data first.')
        return
      }

      // Convert PNG URL to TIFF URL by changing the format parameter
      const tiffUrl = wmsUrl.replace('FORMAT=image/png', 'FORMAT=image/tiff')

      // Download TIFF image
      const response = await fetch(tiffUrl)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const blob = await response.blob()
      
      // Create download link
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `misfr-satellite-data-${new Date().toISOString().split('T')[0]}.tiff`
      link.style.display = 'none'
      
      // Trigger download
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      // Clean up
      URL.revokeObjectURL(url)

    } catch (error) {
      console.error('Error downloading TIFF image:', error)
      alert('Failed to download TIFF image. Please make sure you have loaded satellite data first.\n\nError: ' + (error as Error).message)
    }
  }

  // Clear WMS layers (image overlays) and drawn shapes
  const clearWmsLayers = () => {
    if (!mapInstanceRef.current) return

    try {
      const mapContainer = mapInstanceRef.current.getContainer()
      const imageOverlays = mapContainer.querySelectorAll('.leaflet-image-layer')
      
      if (imageOverlays.length === 0) {
        alert('No satellite data or drawn shapes to clear')
        return
      }

      // Remove all image overlay layers
      imageOverlays.forEach((overlay) => {
        const img = overlay as HTMLImageElement
        if (img.src && img.src.includes('copernicus.eu')) {
          overlay.remove()
        }
      })

      // Clear any WMS tile layers by checking their URLs
      mapInstanceRef.current.eachLayer((layer: any) => {
        if (layer._url && layer._url.includes('copernicus.eu')) {
          mapInstanceRef.current?.removeLayer(layer)
        }
      })

      // Also clear drawn shapes (polygons, rectangles, circles)
      if (drawnItemsRef.current) {
        drawnItemsRef.current.clearLayers()
      }

      console.log('WMS layers and drawn shapes cleared successfully')
      
    } catch (error) {
      console.error('Error clearing WMS layers:', error)
      alert('Failed to clear satellite data and drawn shapes')
    }
  }

  // Shapefile import function
  const importShapefile = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.shp,.zip,.geojson,.json'
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      try {
        onStatusUpdate('Loading shapefile...')
        
        let geojsonData
        
        if (file.name.toLowerCase().endsWith('.zip')) {
          // Handle ZIP file containing shapefile
          const arrayBuffer = await file.arrayBuffer()
          const result = await shp(arrayBuffer)
          // Handle both single FeatureCollection and array of FeatureCollections
          geojsonData = Array.isArray(result) ? result[0] : result
        } else if (file.name.toLowerCase().endsWith('.shp')) {
          // For individual .shp files, we need to handle differently
          // shpjs typically expects ZIP files, but we can try
          const arrayBuffer = await file.arrayBuffer()
          try {
            const result = await shp(arrayBuffer)
            geojsonData = Array.isArray(result) ? result[0] : result
          } catch (err) {
            alert('Shapefile (.shp) files need to be in a ZIP file with their accompanying .dbf, .shx files. Please zip all shapefile files together and try again.')
            onStatusUpdate('Shapefile import failed')
            return
          }
        } else if (file.name.toLowerCase().endsWith('.geojson') || file.name.toLowerCase().endsWith('.json')) {
          // Handle GeoJSON files
          const text = await file.text()
          geojsonData = JSON.parse(text)
        } else {
          alert('Please select a valid shapefile (.zip), GeoJSON (.geojson), or JSON (.json) file')
          onStatusUpdate('Invalid file format')
          return
        }

        // Add the loaded GeoJSON to the map
        if (mapInstanceRef.current && drawnItemsRef.current) {
          // Clear existing drawings
          drawnItemsRef.current.clearLayers()
          
          // Add GeoJSON layer
          const geojsonLayer = L.geoJSON(geojsonData, {
            style: {
              color: '#3b82f6',
              weight: 2,
              fillOpacity: 0.2,
              fillColor: '#3b82f6'
            }
          })
          
          // Add each feature to the drawn items layer
          geojsonLayer.eachLayer((layer) => {
            drawnItemsRef.current?.addLayer(layer)
          })
          
          // Fit map to the imported shape bounds
          if (geojsonLayer.getBounds().isValid()) {
            mapInstanceRef.current.fitBounds(geojsonLayer.getBounds())
            
            // Trigger draw complete callback
            onDrawComplete(geojsonLayer.getBounds(), 'polygon')
            onDrawCreated?.()
          }
          
          onStatusUpdate(`Shapefile imported: ${file.name}`)
          console.log('Shapefile imported successfully:', geojsonData)
        }
        
      } catch (error) {
        console.error('Error importing shapefile:', error)
        alert('Failed to import shapefile. Please make sure the file is a valid shapefile ZIP or GeoJSON file.')
        onStatusUpdate('Shapefile import failed')
      }
    }
    
    input.click()
  }


  // Zoom functions
  const zoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn()
    }
  }

  const zoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut()
    }
  }

  // Expose drawing functions to parent via ref
  useEffect(() => {
    const mapCore = {
      enablePolygonDrawing,
      enableRectangleDrawing,
      clearAllDrawings,
      addImageOverlay,
      getDrawnBounds,
      downloadMapImage,
      downloadTiffImage,
      clearWmsLayers,
      importShapefile,
      zoomIn,
      zoomOut
    }
    
    // Store on window for parent access (simple approach for this refactor)
    ;(window as any).mapCore = mapCore
  }, [])

  return (
    <div ref={mapRef} className={`h-full w-full ${className}`} />
  )
}