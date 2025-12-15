import ee
import folium
import geopandas as gpd
from branca.colormap import LinearColormap
import logging
import sys
import json

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Earth Engine
try:
    ee.Initialize(project='test-479119')
    logger.info("Google Earth Engine initialized successfully.")
except Exception as e:
    logger.error(f"Error initializing Earth Engine: {e}")
    sys.exit(1)

def calculate_agricultural_metric(region_geometry, start_date, end_date):
    """
    Calculate agricultural productivity metric using Sentinel-2 NDVI
    Returns mean NDVI-based biomass estimate
    """
    # Load Sentinel-2 collection
    s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED') \
        .filterDate(start_date, end_date) \
        .filterBounds(region_geometry) \
        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    
    # Function to calculate NDVI
    def add_ndvi(image):
        ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
        return image.addBands(ndvi)
    
    # Calculate NDVI for all images
    s2_ndvi = s2.map(add_ndvi)
    
    # Get median NDVI for the period
    ndvi_median = s2_ndvi.select('NDVI').median()
    
    # Convert NDVI to approximate biomass/productivity (scaled to t/ha)
    # This is a simplified conversion: (NDVI + 1) * 5 gives range ~0-10 t/ha
    productivity = ndvi_median.add(1).multiply(5).rename('productivity')
    
    return productivity

def get_africa_regions():
    """
    Get African country boundaries from GEE
    """
    # Load country boundaries
    countries = ee.FeatureCollection('USDOS/LSIB_SIMPLE/2017')
    
    # Filter for African countries
    africa = countries.filter(ee.Filter.inList('wld_rgn', ['Africa']))
    
    return africa

def calculate_zonal_stats(productivity_image, regions):
    """
    Calculate mean productivity for each region
    """
    def calculate_mean(feature):
        # Calculate mean productivity in the region
        stats = productivity_image.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=feature.geometry(),
            scale=1000,  # 1km resolution for faster processing
            maxPixels=1e9
        )
        return feature.set('productivity', stats.get('productivity'))
    
    # Calculate stats for all regions
    regions_with_stats = regions.map(calculate_mean)
    
    return regions_with_stats

def create_choropleth_map(regions_with_stats, center=[0, 20], zoom=3):
    """
    Create a folium map with choropleth visualization
    """
    # Convert to GeoJSON
    geojson_data = regions_with_stats.getInfo()
    
    # Create base map
    m = folium.Map(location=center, zoom_start=zoom, tiles='OpenStreetMap')
    
    # Extract productivity values for color scaling
    values = []
    for feature in geojson_data['features']:
        prod = feature['properties'].get('productivity')
        if prod is not None:
            values.append(prod)
    
    if not values:
        logger.error("No productivity values calculated!")
        return m
    
    # Create colormap (yellow to dark green, like your friend's map)
    min_val = min(values)
    max_val = max(values)
    colormap = LinearColormap(
        colors=['#FFFF00', '#ADFF2F', '#7FFF00', '#00FF00', '#32CD32', '#228B22', '#006400'],
        vmin=min_val,
        vmax=max_val,
        caption='Agricultural Productivity (t/ha equivalent)'
    )
    
    # Add regions to map
    for feature in geojson_data['features']:
        prod = feature['properties'].get('productivity')
        if prod is not None:
            color = colormap(prod)
            
            folium.GeoJson(
                feature,
                style_function=lambda x, color=color: {
                    'fillColor': color,
                    'color': 'black',
                    'weight': 1,
                    'fillOpacity': 0.7
                },
                tooltip=folium.Tooltip(
                    f"{feature['properties'].get('country_na', 'Unknown')}: {prod:.2f} t/ha"
                )
            ).add_to(m)
    
    # Add colormap to map
    colormap.add_to(m)
    
    return m

def main():
    """
    Main execution function
    """
    logger.info("Starting Africa agricultural productivity mapping...")
    
    # Parameters
    start_date = '2020-01-01'
    end_date = '2020-12-31'
    
    # Get Africa regions
    logger.info("Loading African country boundaries...")
    africa_regions = get_africa_regions()
    
    # Get a sample region for initial productivity calculation
    logger.info("Calculating productivity metrics for Africa...")
    africa_geometry = africa_regions.geometry()
    productivity_image = calculate_agricultural_metric(africa_geometry, start_date, end_date)
    
    # Calculate zonal statistics
    logger.info("Calculating zonal statistics for each country...")
    regions_with_stats = calculate_zonal_stats(productivity_image, africa_regions)
    
    # Create map
    logger.info("Creating choropleth map...")
    map_obj = create_choropleth_map(regions_with_stats)
    
    # Save map
    output_file = 'africa_productivity_map_2020.html'
    map_obj.save(output_file)
    logger.info(f"Map saved to {output_file}")
    
    # Export data as CSV (optional)
    logger.info("Exporting data to CSV...")
    try:
        geojson_data = regions_with_stats.getInfo()
        
        # Extract data for CSV
        csv_data = []
        for feature in geojson_data['features']:
            csv_data.append({
                'country': feature['properties'].get('country_na', 'Unknown'),
                'productivity_tha': feature['properties'].get('productivity', None)
            })
        
        # Save to CSV
        import pandas as pd
        df = pd.DataFrame(csv_data)
        df.to_csv('africa_productivity_2020.csv', index=False)
        logger.info("Data exported to africa_productivity_2020.csv")
        
    except Exception as e:
        logger.warning(f"Could not export CSV: {e}")
    
    logger.info("Done! Open africa_productivity_map_2020.html in your browser.")

if __name__ == "__main__":
    main()