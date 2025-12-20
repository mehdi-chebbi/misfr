from flask import Flask, request, jsonify, Response, send_from_directory
from flask_cors import CORS
import ee
import json
import sys
from datetime import datetime, timedelta
from typing import List, Dict, Any
import logging
import os
import requests
import base64
import uuid
from concurrent.futures import ThreadPoolExecutor
import threading
import time

# Import vision API
from vision_api import initialize_vision_api, get_vision_api

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Thread pool for async operations
executor = ThreadPoolExecutor(max_workers=10)
# Thread pool for WMS downloads
wms_executor = ThreadPoolExecutor(max_workers=5)

# Initialize Google Earth Engine
try:
    ee.Initialize(project='test-479119')
    logger.info("Google Earth Engine initialized successfully.")
except Exception as e:
    logger.error(f"Error initializing Earth Engine: {e}")
    sys.exit(1)

# Initialize Vision API - HARDCODED API KEY
# Replace 'your-api-key-here' with your actual NVIDIA Nemotron API key
VISION_API_KEY = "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"  # <-- CHANGE THIS TO YOUR ACTUAL API KEY

if VISION_API_KEY and VISION_API_KEY != "your-api-key-here":
    try:
        initialize_vision_api(VISION_API_KEY)
        logger.info("Vision API initialized successfully.")
    except Exception as e:
        logger.error(f"Error initializing Vision API: {e}")
else:
    logger.warning("Please update the hardcoded API key in app.py (line 32)")

# Index configurations
INDICES_CONFIG = {
    # Original indices
    'NDVI': {
        'name': 'Normalized Difference Vegetation Index',
        'description': 'Measures vegetation health and density',
        'formula': '(NIR - RED) / (NIR + RED)',
        'bands': ['B8', 'B4']
    },
    'NDWI': {
        'name': 'Normalized Difference Water Index',
        'description': 'Detects water bodies and vegetation moisture',
        'formula': '(GREEN - NIR) / (GREEN + NIR)',
        'bands': ['B3', 'B8']
    },
    'EVI': {
        'name': 'Enhanced Vegetation Index',
        'description': 'Improved vegetation index with atmospheric correction',
        'formula': '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))',
        'bands': ['B8', 'B4', 'B2']
    },
    'NDSI': {
        'name': 'Normalized Difference Snow Index',
        'description': 'Detects snow cover and snow melt',
        'formula': '(GREEN - SWIR) / (GREEN + SWIR)',
        'bands': ['B3', 'B11']
    },
    'NBR': {
        'name': 'Normalized Burn Ratio',
        'description': 'Detects burn scars and vegetation stress',
        'formula': '(NIR - SWIR) / (NIR + SWIR)',
        'bands': ['B8', 'B12']
    },
    'SAVI': {
        'name': 'Soil Adjusted Vegetation Index',
        'description': 'Vegetation index adjusted for soil brightness',
        'formula': '((NIR - RED) / (NIR + RED + L)) * (1 + L)',
        'bands': ['B8', 'B4']
    },
    'LAI': {
        'name': 'Leaf Area Index',
        'description': 'One-sided green leaf area per unit ground surface area',
        'formula': '3.618 * EVI - 0.118',
        'bands': ['B8', 'B4', 'B2']
    },

    # New indices
    'OSAVI': {
        'name': 'Optimized Soil Adjusted Vegetation Index',
        'description': 'Reduced soil influence index',
        'formula': '(NIR - RED) / (NIR + RED + 0.16)',
        'bands': ['B8', 'B4']
    },
    'NDRE': {
        'name': 'Normalized Difference Red Edge Index',
        'description': 'Sensitive to chlorophyll and plant stress',
        'formula': '(NIR - RED_EDGE) / (NIR + RED_EDGE)',
        'bands': ['B8', 'B5']
    },
    'NDBI': {
        'name': 'Normalized Difference Built-Up Index',
        'description': 'Detects urban and built areas',
        'formula': '(SWIR - NIR) / (SWIR + NIR)',
        'bands': ['B11', 'B8']
    },
    'BSI': {
        'name': 'Bare Soil Index',
        'description': 'Highlights bare and sparsely vegetated soil',
        'formula': '((SWIR + RED) - (NIR + BLUE)) / ((SWIR + RED) + (NIR + BLUE))',
        'bands': ['B11', 'B4', 'B8', 'B2']
    },
    'TRUE_COLOR': {
        'name': 'True Color Composite',
        'description': 'Visual natural color view (RGB)',
        'formula': 'RGB_VIEW',
        'bands': ['B4', 'B3', 'B2']
    },
    'FALSE_COLOR': {
        'name': 'False Color Composite',
        'description': 'False color highlighting vegetation',
        'formula': 'RGB_VIEW',
        'bands': ['B8', 'B4', 'B3']
    },
    'FALSE_COLOR_URBAN': {
        'name': 'False Color (Urban)',
        'description': 'False color emphasizing built-up areas',
        'formula': 'RGB_VIEW',
        'bands': ['B11', 'B8', 'B2']
    },
    'EVI-CUSTOM': {
        'name': 'Enhanced Vegetation Index (Custom)',
        'description': 'User-defined variation of EVI',
        'formula': '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))',
        'bands': ['B8', 'B4', 'B2']
    },
    'SAVI-CUSTOM': {
        'name': 'Soil Adjusted Vegetation Index (Custom)',
        'description': 'User-defined SAVI variant',
        'formula': '((NIR - RED) / (NIR + RED + L)) * (1 + L)',
        'bands': ['B8', 'B4']
    },
    'NDWIIII': {
        'name': 'NDWI (Alternate Water Index)',
        'description': 'Alternative water content index',
        'formula': '(GREEN - SWIR) / (GREEN + SWIR)',
        'bands': ['B3', 'B11']
    },
    'FARPAR': {
        'name': 'FAPAR (Absorbed PAR)',
        'description': 'Fraction of absorbed photosynthetically active radiation',
        'formula': 'MODEL_DERIVED',
        'bands': []
    },
    'NBR_RAW': {
        'name': 'Raw Normalized Burn Ratio',
        'description': 'Unprocessed burn ratio output',
        'formula': '(NIR - SWIR) / (NIR + SWIR)',
        'bands': ['B8', 'B12']
    },
    'DEFORESTATION': {
        'name': 'Deforestation Indicator',
        'description': 'Forest loss/change detection metric',
        'formula': 'CHANGE_DETECTION_BASED',
        'bands': []
    }
}


def calculate_indices(image: ee.Image, selected_indices: List[str]) -> ee.Image:
    """
    Calculate selected spectral indices for a single image.
    
    Args:
        image: Sentinel-2 image
        selected_indices: List of index names to calculate
        
    Returns:
        Image with calculated index bands
    """
    bands = {
        'BLUE': image.select('B2'),
        'GREEN': image.select('B3'),
        'RED': image.select('B4'),
        'NIR': image.select('B8'),
        'SWIR': image.select('B12')
    }
    
    calculated_indices = []
    
    for index_name in selected_indices:
        if index_name == 'NDVI':
            ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
            calculated_indices.append(ndvi)
            
        elif index_name == 'NDWI':
            ndwi = image.normalizedDifference(['B3', 'B8']).rename('NDWI')
            calculated_indices.append(ndwi)
            
        elif index_name == 'EVI':
            evi = image.expression(
                '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))', {
                    'NIR': bands['NIR'], 
                    'RED': bands['RED'], 
                    'BLUE': bands['BLUE']
                }
            ).rename('EVI')
            calculated_indices.append(evi)
            
        elif index_name == 'NDSI':
            ndsi = image.normalizedDifference(['B11', 'B12']).rename('NDSI')
            calculated_indices.append(ndsi)
            
        elif index_name == 'NBR':
            nbr = image.normalizedDifference(['B8', 'B12']).rename('NBR')
            calculated_indices.append(nbr)
            
        elif index_name == 'SAVI':
            savi = image.expression(
                '((NIR - RED) / (NIR + RED + L)) * (1 + L)', {
                    'NIR': bands['NIR'], 
                    'RED': bands['RED'], 
                    'L': 0.5
                }
            ).rename('SAVI')
            calculated_indices.append(savi)
            
        elif index_name == 'LAI':
            # First calculate EVI, then convert to LAI using empirical relationship
            evi = image.expression(
                '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))', {
                    'NIR': bands['NIR'], 
                    'RED': bands['RED'], 
                    'BLUE': bands['BLUE']
                }
            )
            lai = evi.expression('3.618 * EVI - 0.118', {'EVI': evi}).rename('LAI')
            calculated_indices.append(lai)
    
    # Add all calculated indices to the image
    if calculated_indices:
        return image.addBands(calculated_indices)
    else:
        return image

def get_time_series_data_sync(geometry: List[List[float]], start_date: str, end_date: str, 
                           selected_indices: List[str]) -> Dict[str, Any]:
    """
    Synchronous version of get_time_series_data - runs in thread pool.
    """
    try:
        # Create AOI geometry
        aoi = ee.Geometry.Polygon(geometry)
        
        # Load Sentinel-2 collection
        s2_collection = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
                          .filterDate(start_date, end_date)
                          .filterBounds(aoi)
                          .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20)))
        
        # Calculate indices for all images
        def add_indices_to_image(image):
            return calculate_indices(image, selected_indices)
        
        indexed_collection = s2_collection.map(add_indices_to_image)
        
        # Get time series data for each index with all statistical measures
        time_series_data = {}
        total_data_points = 0
        
        for index_name in selected_indices:
            # Calculate all statistics for each image
            def calculate_all_stats(image):
                # Calculate all statistics in one go for efficiency
                stats = image.select(index_name).reduceRegion(
                    reducer=ee.Reducer.mean().combine(
                        ee.Reducer.min(), None, True
                    ).combine(
                        ee.Reducer.max(), None, True
                    ).combine(
                        ee.Reducer.stdDev(), None, True
                    ),
                    geometry=aoi,
                    scale=10,
                    maxPixels=1e9
                )
                
                # Get date in YYYY-MM-DD format
                date = ee.Date(image.get('system:time_start')).format('YYYY-MM-dd')
                
                return image.set({
                    'date': date,
                    'mean': stats.get(index_name + '_mean'),
                    'min': stats.get(index_name + '_min'),
                    'max': stats.get(index_name + '_max'),
                    'stdDev': stats.get(index_name + '_stdDev')
                })
            
            # Apply calculations to all images
            stats_collection = indexed_collection.select(index_name).map(calculate_all_stats)
            
            # Get all data with dates and statistics
            all_data = stats_collection.getInfo()
            
            # Group by date and aggregate multiple images from same date
            date_groups = {}
            total_images_processed = 0
            
            for feature in all_data.get('features', []):
                props = feature.get('properties', {})
                date = props.get('date')
                mean_val = props.get('mean')
                
                total_images_processed += 1
                
                if date and mean_val is not None:
                    if date not in date_groups:
                        date_groups[date] = {
                            'means': [],
                            'mins': [],
                            'maxs': [],
                            'stdDevs': []
                        }
                    
                    # Collect all values for this date
                    date_groups[date]['means'].append(mean_val)
                    if props.get('min') is not None:
                        date_groups[date]['mins'].append(props.get('min'))
                    if props.get('max') is not None:
                        date_groups[date]['maxs'].append(props.get('max'))
                    if props.get('stdDev') is not None:
                        date_groups[date]['stdDevs'].append(props.get('stdDev'))
            
              # Log aggregation details
            logger.info(f"Date aggregation details for {index_name}:")
            dates_with_multiple_images = 0
            for date, values in date_groups.items():
                if len(values['means']) > 1:
                    dates_with_multiple_images += 1
                    logger.info(f"  Date {date}: {len(values['means'])} images aggregated")
            
            if dates_with_multiple_images > 0:
                logger.info(f"Found {dates_with_multiple_images} dates with multiple images - these have been aggregated")
            else:
                logger.info("No duplicate dates found - all images were from unique dates")
            
            # Calculate aggregated statistics for each date
            valid_data = []
            for date, values in sorted(date_groups.items()):
                # Calculate aggregated statistics across all images for this date
                aggregated_mean = sum(values['means']) / len(values['means'])
                aggregated_min = min(values['mins']) if values['mins'] else aggregated_mean
                aggregated_max = max(values['maxs']) if values['maxs'] else aggregated_mean
                aggregated_std = sum(values['stdDevs']) / len(values['stdDevs']) if values['stdDevs'] else 0
                
                valid_data.append({
                    'date': date,
                    'mean': round(float(aggregated_mean), 4),
                    'min': round(float(aggregated_min), 4),
                    'max': round(float(aggregated_max), 4),
                    'stdDev': round(float(aggregated_std), 4)
                })
            
            logger.info(f"Processed {len(date_groups)} unique dates for {index_name}")
            logger.info(f"Total images processed: {total_images_processed}")
            logger.info(f"Valid data points: {len(valid_data)}")
            
            if valid_data:
                logger.info(f"First valid data point: {valid_data[0]}")
                total_data_points = len(valid_data)
            
            time_series_data[index_name] = {
                'name': INDICES_CONFIG[index_name]['name'],
                'description': INDICES_CONFIG[index_name]['description'],
                'data': valid_data
            }
        
        return {
            'success': True,
            'geometry': geometry,
            'date_range': {'start': start_date, 'end': end_date},
            'indices': time_series_data,
            'total_images': total_data_points,
            'aggregation_info': f'Images aggregated by date to remove duplicates'
        }
        
    except Exception as e:
        logger.error(f"Error processing time series data: {e}")
        return {
            'success': False,
            'error': str(e)
        }

def get_time_series_data_threaded(geometry: List[List[float]], start_date: str, end_date: str, 
                              selected_indices: List[str]):
    """
    Thread-based wrapper for get_time_series_data that runs in thread pool.
    This prevents blocking the main Flask worker.
    """
    start_time = time.time()
    logger.info(f"Starting threaded time series calculation for {len(selected_indices)} indices")
    
    # Submit the blocking function to thread pool
    future = executor.submit(get_time_series_data_sync, geometry, start_date, end_date, selected_indices)
    
    # Get result (this will block, but worker can handle other requests in thread pool)
    try:
        result = future.result(timeout=300)  # 5 minute timeout
        end_time = time.time()
        logger.info(f"Threaded time series calculation completed in {end_time - start_time:.2f} seconds")
        return result
    except Exception as e:
        end_time = time.time()
        logger.error(f"Thread pool execution error after {end_time - start_time:.2f} seconds: {e}")
        return {
            'success': False,
            'error': str(e)
        }

def download_satellite_image_sync(wms_url: str, image_path: str) -> bool:
    """Synchronous satellite image download - runs in thread pool."""
    try:
        logger.info(f"Attempting to download from: {wms_url}")
        response = requests.get(wms_url, timeout=30)
        response.raise_for_status()
        
        # Ensure directory exists before writing
        os.makedirs('ai-images', exist_ok=True)
        
        logger.info(f"Writing to file: {image_path}")
        with open(image_path, 'wb') as f:
            f.write(response.content)
        
        logger.info(f"Successfully downloaded image to {image_path}")
        return True
        
    except Exception as e:
        logger.error(f"Error downloading satellite image: {e}")
        return False

def download_satellite_image_threaded(wms_url: str, image_path: str) -> bool:
    """Download satellite image using thread pool to avoid blocking worker."""
    try:
        start_time = time.time()
        logger.info(f"🛰 Starting threaded WMS image download")
        
        # Submit blocking download to thread pool
        future = wms_executor.submit(download_satellite_image_sync, wms_url, image_path)
        result = future.result(timeout=120)  # 2 minute timeout
        
        end_time = time.time()
        duration = end_time - start_time
        logger.info(f"✅ Threaded WMS download completed in {duration:.2f} seconds")
        
        return result
        
    except Exception as e:
        end_time = time.time()
        duration = end_time - start_time
        logger.error(f"❌ Threaded WMS download failed after {duration:.2f} seconds: {e}")
        return False

def download_comparison_images_sync(image1_url: str, image2_url: str, image1_path: str, image2_path: str) -> bool:
    """Synchronous comparison images download - runs in thread pool."""
    try:
        logger.info(f"Downloading comparison images synchronously")
        
        # Download first image
        response1 = requests.get(image1_url, timeout=60)
        response1.raise_for_status()
        
        with open(image1_path, 'wb') as f:
            f.write(response1.content)
        
        # Download second image
        response2 = requests.get(image2_url, timeout=60)
        response2.raise_for_status()
        
        with open(image2_path, 'wb') as f:
            f.write(response2.content)
        
        logger.info(f"Successfully downloaded both comparison images")
        return True
        
    except Exception as e:
        logger.error(f"Error downloading comparison images: {e}")
        return False

def download_comparison_images_threaded(image1_url: str, image2_url: str, image1_path: str, image2_path: str) -> bool:
    """Download comparison images using thread pool to avoid blocking worker."""
    try:
        start_time = time.time()
        logger.info(f"🛰 Starting threaded comparison images download")
        
        # Submit blocking download to thread pool
        future = wms_executor.submit(download_comparison_images_sync, image1_url, image2_url, image1_path, image2_path)
        result = future.result(timeout=180)  # 3 minute timeout
        
        end_time = time.time()
        duration = end_time - start_time
        logger.info(f"✅ Threaded comparison download completed in {duration:.2f} seconds")
        
        return result
        
    except Exception as e:
        end_time = time.time()
        duration = end_time - start_time
        logger.error(f"❌ Threaded comparison download failed after {duration:.2f} seconds: {e}")
        return False

@app.route('/api/indices', methods=['GET'])
def get_available_indices():
    """Get list of available spectral indices with their descriptions."""
    return jsonify({
        'success': True,
        'indices': INDICES_CONFIG
    })

@app.route('/api/time_series', methods=['POST'])
def calculate_time_series():
    """
    Calculate time series data for selected indices.
    
    Expected JSON payload:
    {
        "geometry": [[lon1, lat1], [lon2, lat2], ...],
        "start_date": "YYYY-MM-DD",
        "end_date": "YYYY-MM-DD",
        "indices": ["NDVI", "EVI", "LAI"]
    }
    """
    request_start = time.time()
    logger.info(f"🚀 NEW TIME SERIES REQUEST RECEIVED at {datetime.now().isoformat()}")
    
    try:
        data = request.get_json()
        logger.info(f"Received data: {data}")
        
        # Validate input
        if not data:
            return jsonify({
                'success': False,
                'error': 'No JSON data provided'
            }), 400
        
        logger.info(f"Data keys: {list(data.keys())}")
        
        required_fields = ['geometry', 'start_date', 'end_date', 'indices']
        for field in required_fields:
            if field not in data:
                logger.error(f"Missing field: {field}")
                return jsonify({
                    'success': False,
                    'error': f'Missing required field: {field}'
                }), 400
        
        geometry = data['geometry']
        start_date = data['start_date']
        end_date = data['end_date']
        selected_indices = data['indices']
        
        # Validate indices
        invalid_indices = [idx for idx in selected_indices if idx not in INDICES_CONFIG]
        if invalid_indices:
            return jsonify({
                'success': False,
                'error': f'Invalid indices: {invalid_indices}'
            }), 400
        
        # Validate date format
        try:
            datetime.strptime(start_date, '%Y-%m-%d')
            datetime.strptime(end_date, '%Y-%m-%d')
        except ValueError:
            return jsonify({
                'success': False,
                'error': 'Invalid date format. Use YYYY-MM-DD'
            }), 400
        
        # Process the request
        logger.info(f"Processing time series request for indices: {selected_indices}")
        logger.info(f"Date range: {start_date} to {end_date}")
        logger.info(f"Geometry: {geometry}")
        
        # Run the blocking operation in thread pool to avoid blocking the worker
        result = get_time_series_data_threaded(geometry, start_date, end_date, selected_indices)
        
        request_end = time.time()
        total_time = request_end - request_start
        logger.info(f"✅ TIME SERIES REQUEST COMPLETED in {total_time:.2f} seconds")
        
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Error in time series endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'success': True,
        'status': 'healthy',
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/vision/chat', methods=['POST'])
def vision_chat():
    """
    Chat with Nemotron Vision model.
    
    Expected JSON payload:
    {
        "message": "Your message here",
        "images": ["base64_encoded_image_1", "base64_encoded_image_2"]  // optional
    }
    """
    try:
        vision_api_instance = get_vision_api()
        if not vision_api_instance:
            return jsonify({
                'success': False,
                'error': 'Vision API not initialized. Please check API key configuration.'
            }), 503
        
        data = request.get_json()
        if not data:
            return jsonify({
                'success': False,
                'error': 'No JSON data provided'
            }), 400
        
        message = data.get('message', '')
        images = data.get('images', [])
        context = data.get('context', [])  # Add context support
        
        if not message and not images:
            return jsonify({
                'success': False,
                'error': 'Please provide a message or images'
            }), 400
        
        # Build context-aware message
        if context:
            context_text = "\n\nPrevious conversation:\n"
            for ctx in context[-5:]:  # Last 5 messages for context
                context_text += f"{ctx['role']}: {ctx['content']}\n"
            context_text += f"\nCurrent question: {message}"
            message = context_text
        
        # Call vision API
        result = vision_api_instance.simple_chat(message)
        
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Error in vision chat endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/vision/chat_stream', methods=['POST'])
def vision_chat_stream():
    """
    Chat with Nemotron Vision model with streaming response.
    
    Expected JSON payload:
    {
        "message": "Your message here",
        "context": [{"role": "user/assistant", "content": "..."}]  // optional
    }
    """
    try:
        vision_api_instance = get_vision_api()
        if not vision_api_instance:
            return jsonify({
                'success': False,
                'error': 'Vision API not initialized. Please check API key configuration.'
            }), 503
        
        data = request.get_json()
        if not data:
            return jsonify({
                'success': False,
                'error': 'No JSON data provided'
            }), 400
        
        message = data.get('message', '')
        context = data.get('context', [])
        images = data.get('images', [])  # Add images support
        
        if not message and not images:
            return jsonify({
                'success': False,
                'error': 'Please provide a message or images'
            }), 400
        
        # Build context-aware message
        if context:
            context_text = "\n\nPrevious conversation:\n"
            for ctx in context[-5:]:  # Last 5 messages for context
                context_text += f"{ctx['role']}: {ctx['content']}\n"
            context_text += f"\nCurrent question: {message}"
            message = context_text
        
        def generate():
            try:
                # Send initial status
                if images:
                    yield f"data: {json.dumps({'type': 'status', 'message': 'Analyzing uploaded images...'})}\n\n"
                else:
                    yield f"data: {json.dumps({'type': 'status', 'message': 'Thinking...'})}\n\n"
                
                # Handle images if provided
                if images:
                    # Save images temporarily for vision API
                    temp_image_paths = []
                    for i, img_data in enumerate(images):
                        try:
                            # Decode base64 image
                            image_data = base64.b64decode(img_data)
                            image_filename = f"upload_{uuid.uuid4().hex[:8]}_{i}.png"
                            image_path = os.path.join('ai-images', image_filename)
                            
                            # Ensure directory exists
                            os.makedirs('ai-images', exist_ok=True)
                            
                            with open(image_path, 'wb') as f:
                                f.write(image_data)
                            
                            temp_image_paths.append(image_path)
                        except Exception as e:
                            logger.error(f"Error saving image {i}: {e}")
                    
                    # Use vision API with images
                    if temp_image_paths:
                        for chunk in vision_api_instance.chat_with_images_stream(message, temp_image_paths):
                            yield f"data: {json.dumps({'type': 'chunk', 'content': chunk})}\n\n"
                        
                        # Clean up temporary images
                        for img_path in temp_image_paths:
                            try:
                                os.remove(img_path)
                            except:
                                pass
                    else:
                        # Fallback to text-only if image processing failed
                        for chunk in vision_api_instance.simple_chat_stream(message):
                            yield f"data: {json.dumps({'type': 'chunk', 'content': chunk})}\n\n"
                else:
                    # Get streaming response from vision API (text only)
                    for chunk in vision_api_instance.simple_chat_stream(message):
                        yield f"data: {json.dumps({'type': 'chunk', 'content': chunk})}\n\n"
                
                # Send completion signal
                yield f"data: {json.dumps({'type': 'complete', 'message': 'Response completed'})}\n\n"
                
            except Exception as e:
                logger.error(f"Error in streaming chat: {e}")
                yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"
        
        return Response(generate(), mimetype='text/event-stream')
        
    except Exception as e:
        logger.error(f"Error in vision chat stream endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/vision/analyze_satellite', methods=['POST'])
def analyze_satellite_image():
    """
    Download satellite image from WMS URL and analyze with AI vision model.
    
    Expected JSON payload:
    {
        "wms_url": "https://sh.dataspace.copernicus.eu/ogc/wms/...",
        "layer": "NDVI",
        "date_range": "Jan 15, 2024 to Feb 15, 2024",
        "cloud_coverage": "25%",
        "location_name": "Sahara Desert, Algeria",
        "address_details": {"city": "Tamanrasset", "country": "Algeria"}
    }
    """
    try:
        vision_api_instance = get_vision_api()
        if not vision_api_instance:
            return jsonify({
                'success': False,
                'error': 'Vision API not initialized. Please check API key configuration.'
            }), 503
        
        data = request.get_json()
        if not data or 'wms_url' not in data:
            return jsonify({
                'success': False,
                'error': 'No WMS URL provided'
            }), 400
        
        wms_url = data['wms_url']
        layer = data.get('layer', 'Unknown')
        date_range = data.get('date_range', 'Unknown')
        cloud_coverage = data.get('cloud_coverage', 'Unknown')
        location_name = data.get('location_name', 'selected area')
        address_details = data.get('address_details', {})
        
        # Generate unique filename with proper path handling
        image_filename = f"satellite_{uuid.uuid4().hex[:8]}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
        # Use os.path.join for proper path handling across platforms
        image_path = os.path.join('ai-images', image_filename)
        
        # Ensure the directory exists
        os.makedirs('ai-images', exist_ok=True)
        
        logger.info(f"Downloading satellite image from: {wms_url}")
        logger.info(f"Saving to: {image_path}")
        
        # Download the satellite image using thread pool
        logger.info(f"🛰 Starting threaded WMS download for satellite analysis")
        if not download_satellite_image_threaded(wms_url, image_path):
            return jsonify({
                'success': False,
                'error': 'Failed to download satellite image'
            }), 500
        
        logger.info(f"✅ Satellite image downloaded successfully: {image_filename}")
        
        # Create analysis context
        analysis_context = f"""Analyze this satellite imagery data:

Location: {location_name}
Layer: {layer}
Date Range: {date_range}
Cloud Coverage: {cloud_coverage}

Analyze the spectral index patterns and environmental conditions visible in this satellite imagery. Focus on what the imagery shows, not location recommendations."""
        
        try:
            # Analyze the downloaded image
            result = vision_api_instance.analyze_image(image_path, analysis_context)
            
            # Add image info to response
            if result.get('success'):
                result['image_info'] = {
                    'filename': image_filename,
                    'layer': layer,
                    'date_range': date_range,
                    'cloud_coverage': cloud_coverage
                }
            
            return jsonify(result)
            
        except Exception as e:
            logger.error(f"Error analyzing satellite image: {e}")
            return jsonify({
                'success': False,
                'error': f'Error analyzing satellite image: {str(e)}'
            }), 500
        
        finally:
            # Clean up: remove the downloaded image after analysis
            try:
                if os.path.exists(image_path):
                    os.remove(image_path)
                    logger.info(f"Cleaned up temporary image: {image_filename}")
                else:
                    logger.warning(f"Image file not found for cleanup: {image_path}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup image {image_path}: {cleanup_error}")
        
    except Exception as e:
        logger.error(f"Error in analyze satellite endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/vision/analyze_map', methods=['POST'])
def analyze_map_screenshot():
    """
    Analyze current map view using vision model.
    
    Expected JSON payload:
    {
        "image_data": "base64_encoded_screenshot",
        "context": "Additional context about the map view"  // optional
    }
    """
    try:
        vision_api_instance = get_vision_api()
        if not vision_api_instance:
            return jsonify({
                'success': False,
                'error': 'Vision API not initialized. Please check API key configuration.'
            }), 503
        
        data = request.get_json()
        if not data or 'image_data' not in data:
            return jsonify({
                'success': False,
                'error': 'No image data provided'
            }), 400
        
        image_data = data['image_data']
        context = data.get('context', 'Analyze this satellite imagery or map view.')
        
        # Create a temporary file for the image using thread pool
        import tempfile
        import base64
        
        def save_temp_file_threaded():
            """Save base64 image to temp file in thread pool."""
            with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as temp_file:
                # Decode base64 and save to temp file
                image_bytes = base64.b64decode(image_data)
                temp_file.write(image_bytes)
                return temp_file.name
        
        # Submit file I/O to thread pool
        try:
            temp_file_path = wms_executor.submit(save_temp_file_threaded).result(timeout=10)
        except Exception as e:
            logger.error(f"Error saving temp file: {e}")
            return jsonify({
                'success': False,
                'error': f'Failed to process image data: {str(e)}'
            }), 500
        
        try:
            # Analyze the image
            result = vision_api_instance.analyze_image(temp_file_path, context)
            return jsonify(result)
        finally:
            # Clean up temp file
            os.unlink(temp_file_path)
        
    except Exception as e:
        logger.error(f"Error in analyze map endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/vision/analyze_satellite_stream', methods=['POST'])
def analyze_satellite_image_stream():
    """
    Stream satellite image analysis with real-time AI responses.
    
    Expected JSON payload:
    {
        "wms_url": "https://sh.dataspace.copernicus.eu/ogc/wms/...",
        "layer": "NDVI",
        "date_range": "Jan 15, 2024 to Feb 15, 2024",
        "cloud_coverage": "25%",
        "location_name": "Sahara Desert, Algeria",
        "address_details": {"city": "Tamanrasset", "country": "Algeria"}
    }
    """
    try:
        vision_api_instance = get_vision_api()
        if not vision_api_instance:
            return jsonify({
                'success': False,
                'error': 'Vision API not initialized. Please check API key configuration.'
            }), 503
        
        data = request.get_json()
        if not data or 'wms_url' not in data:
            return jsonify({
                'success': False,
                'error': 'No WMS URL provided'
            }), 400
        
        wms_url = data['wms_url']
        layer = data.get('layer', 'Unknown')
        date_range = data.get('date_range', 'Unknown')
        cloud_coverage = data.get('cloud_coverage', 'Unknown')
        location_name = data.get('location_name', 'selected area')
        address_details = data.get('address_details', {})
        
        # Use custom message if provided, otherwise use default context
        custom_message = data.get('message')
        if custom_message:
            analysis_context = custom_message
        else:
            analysis_context = f"""Analyze this satellite imagery data:

Location: {location_name}
Layer: {layer}
Date Range: {date_range}
Cloud Coverage: {cloud_coverage}

Analyze the spectral index patterns and environmental conditions visible in this satellite imagery. Focus on what the imagery shows, not location recommendations."""
        
        def generate():
            try:
                # Send initial status
                yield f"data: {json.dumps({'type': 'status', 'message': 'Downloading satellite image...'})}\n\n"
                
                # Generate unique filename
                image_filename = f"satellite_{uuid.uuid4().hex[:8]}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
                image_path = os.path.join('ai-images', image_filename)
                
                # Ensure directory exists
                os.makedirs('ai-images', exist_ok=True)
                
                # Download satellite image using thread pool
                logger.info(f"🛰 Starting threaded WMS download for streaming analysis")
                if not download_satellite_image_threaded(wms_url, image_path):
                    yield f"data: {json.dumps({'type': 'error', 'message': 'Failed to download satellite image'})}\n\n"
                    return
                
                yield f"data: {json.dumps({'type': 'status', 'message': 'Image downloaded, starting AI analysis...'})}\n\n"
                
                # Call streaming vision API
                for chunk in vision_api_instance.analyze_image_stream(image_path, analysis_context):
                    yield f"data: {json.dumps({'type': 'chunk', 'content': chunk})}\n\n"
                
                # Send completion signal
                yield f"data: {json.dumps({'type': 'complete', 'message': 'Analysis complete'})}\n\n"
                
            except requests.exceptions.RequestException as e:
                yield f"data: {json.dumps({'type': 'error', 'message': f'Failed to download satellite image: {str(e)}'})}\n\n"
            except Exception as e:
                yield f"data: {json.dumps({'type': 'error', 'message': f'Error during analysis: {str(e)}'})}\n\n"
            finally:
                # Clean up
                try:
                    if 'image_path' in locals() and os.path.exists(image_path):
                        os.remove(image_path)
                except:
                    pass
        
        return Response(generate(), mimetype='text/plain')
        
    except Exception as e:
        logger.error(f"Error in analyze satellite stream endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/comparison/download', methods=['POST'])
def download_comparison_images():
    """
    Download and save comparison images for two different date ranges.
    
    Expected JSON payload (new format):
    {
        "layer": "NDVI-L2A",
        "date1": "2024-01-15T00:00:00Z",
        "endDate1": "2024-02-15T00:00:00Z",
        "date2": "2024-02-20T00:00:00Z", 
        "endDate2": "2024-03-20T00:00:00Z",
        "bbox": "lat1,lng1,lat2,lng2",
        "cloudPercentage": 20
    }
    
    Legacy format (backward compatible):
    {
        "layer": "NDVI-L2A",
        "date1": "2024-01-15T00:00:00Z",
        "date2": "2024-02-15T00:00:00Z",
        "bbox": "lat1,lng1,lat2,lng2",
        "cloudPercentage": 20
    }
    """
    try:
        data = request.get_json()
        logger.info(f"Received comparison request: {data}")
        
        # Validate input
        if not data:
            return jsonify({
                'success': False,
                'error': 'No JSON data provided'
            }), 400
        
        # Support both old format (for backward compatibility) and new format
        if 'endDate1' in data and 'endDate2' in data:
            # New format with date ranges
            required_fields = ['layer', 'date1', 'endDate1', 'date2', 'endDate2', 'bbox', 'cloudPercentage']
            for field in required_fields:
                if field not in data:
                    logger.error(f"Missing field: {field}")
                    return jsonify({
                        'success': False,
                        'error': f'Missing required field: {field}'
                    }), 400
            
            layer = data['layer']
            date1 = data['date1']
            end_date1 = data['endDate1']
            date2 = data['date2']
            end_date2 = data['endDate2']
            bbox = data['bbox']
            cloud_percentage = data['cloudPercentage']
            
            # Use date ranges in URLs
            time1 = f"{date1}/{end_date1}"
            time2 = f"{date2}/{end_date2}"
            
        else:
            # Old format for backward compatibility
            required_fields = ['layer', 'date1', 'date2', 'bbox', 'cloudPercentage']
            for field in required_fields:
                if field not in data:
                    logger.error(f"Missing field: {field}")
                    return jsonify({
                        'success': False,
                        'error': f'Missing required field: {field}'
                    }), 400
            
            layer = data['layer']
            date1 = data['date1']
            date2 = data['date2']
            bbox = data['bbox']
            cloud_percentage = data['cloudPercentage']
            
            # Use single dates for backward compatibility
            time1 = date1
            time2 = date2
        
        # Create comparison-images directory if it doesn't exist
        comparison_dir = os.path.join(os.path.dirname(__file__), 'comparison-images')
        os.makedirs(comparison_dir, exist_ok=True)
        
        # Generate unique filenames
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        image1_filename = f"image1_{timestamp}.png"
        image2_filename = f"image2_{timestamp}.png"
        image1_path = os.path.join(comparison_dir, image1_filename)
        image2_path = os.path.join(comparison_dir, image2_filename)
        
        # Construct WMS URLs for both dates
        base_wms_url = "https://sh.dataspace.copernicus.eu/ogc/wms/3bd4722b-13ea-4bab-9825-4f5f4f71240c"
        
        # For date1 range
        image1_url = f"{base_wms_url}?" \
            f"SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={layer}" \
            f"&BBOX={bbox}&CRS=EPSG:4326&WIDTH=2500&HEIGHT=2500&FORMAT=image/png" \
            f"&TIME={time1}&MAXCC={cloud_percentage}"
        
        # For date2 range
        image2_url = f"{base_wms_url}?" \
            f"SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={layer}" \
            f"&BBOX={bbox}&CRS=EPSG:4326&WIDTH=2500&HEIGHT=2500&FORMAT=image/png" \
            f"&TIME={time2}&MAXCC={cloud_percentage}"
        
        logger.info(f"Downloading comparison images:")
        logger.info(f"Image 1 URL: {image1_url}")
        logger.info(f"Image 2 URL: {image2_url}")
        
        # Download both images using thread pool
        logger.info(f"🔄 Starting threaded comparison downloads")
        start_time = time.time()
        
        # Use the existing threaded download function
        success = download_comparison_images_threaded(image1_url, image2_url, image1_path, image2_path)
        
        end_time = time.time()
        duration = end_time - start_time
        logger.info(f"✅ Threaded comparison downloads completed in {duration:.2f} seconds")
        
        if not success:
            # Clean up any partially downloaded files
            for filepath in [image1_path, image2_path]:
                if os.path.exists(filepath):
                    os.remove(filepath)
            
            return jsonify({
                'success': False,
                'error': 'Failed to download one or both comparison images'
            }), 500
        
        # Create accessible URLs for the frontend
        # Since Flask serves from the flask_api directory, we need relative paths
        image1_url_frontend = f"http://localhost:5000/comparison-images/{image1_filename}"
        image2_url_frontend = f"http://localhost:5000/comparison-images/{image2_filename}"
        
        logger.info(f"Comparison images downloaded successfully:")
        logger.info(f"Image 1: {image1_url_frontend}")
        logger.info(f"Image 2: {image2_url_frontend}")
        
        return jsonify({
            'success': True,
            'image1_url': image1_url_frontend,
            'image2_url': image2_url_frontend,
            'date1': date1,
            'date2': date2,
            'time_range1': time1,
            'time_range2': time2,
            'layer': layer,
            'message': 'Comparison images downloaded successfully'
        })
        
    except Exception as e:
        logger.error(f"Error in comparison download endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

# Serve static files from comparison-images directory
@app.route('/comparison-images/<filename>')
def serve_comparison_image(filename):
    """Serve comparison images."""
    try:
        comparison_dir = os.path.join(os.path.dirname(__file__), 'comparison-images')
        return send_from_directory(comparison_dir, filename)
    except Exception as e:
        logger.error(f"Error serving comparison image {filename}: {e}")
        return jsonify({
            'success': False,
            'error': 'Image not found'
        }), 404

@app.route('/api/cinema/generate', methods=['POST'])
def generate_cinema_series():
    """
    Generate time series cinema by dividing date range into multiple periods.
    
    Expected JSON payload:
    {
        "layer": "NDVI-L2A",
        "startDate": "2024-01-01T00:00:00Z",
        "endDate": "2024-02-01T00:00:00Z",
        "bbox": "lat1,lng1,lat2,lng2",
        "cloudPercentage": 20,
        "imagesPerPeriod": 5
    }
    """
    try:
        data = request.get_json()
        logger.info(f"Received cinema request: {data}")
        
        # Validate input
        if not data:
            return jsonify({
                'success': False,
                'error': 'No JSON data provided'
            }), 400
        
        required_fields = ['layer', 'startDate', 'endDate', 'bbox', 'cloudPercentage', 'imagesPerPeriod']
        for field in required_fields:
            if field not in data:
                logger.error(f"Missing field: {field}")
                return jsonify({
                    'success': False,
                    'error': f'Missing required field: {field}'
                }), 400
        
        layer = data['layer']
        start_date_str = data['startDate']
        end_date_str = data['endDate']
        bbox = data['bbox']
        cloud_percentage = data['cloudPercentage']
        images_per_period = data['imagesPerPeriod']
        
        # Parse dates
        start_date = datetime.fromisoformat(start_date_str.replace('Z', '+00:00'))
        end_date = datetime.fromisoformat(end_date_str.replace('Z', '+00:00'))
        
        # Calculate period duration
        total_duration = end_date - start_date
        period_duration = total_duration / images_per_period
        
        logger.info(f"Generating {images_per_period} periods from {start_date_str} to {end_date_str}")
        logger.info(f"Period duration: {period_duration}")
        
        # Create cinema-images directory if it doesn't exist
        cinema_dir = os.path.join(os.path.dirname(__file__), 'cinema-images')
        os.makedirs(cinema_dir, exist_ok=True)
        
        # Generate unique filenames and prepare download tasks
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        base_wms_url = "https://sh.dataspace.copernicus.eu/ogc/wms/3bd4722b-13ea-4bab-9825-4f5f4f71240c"
        
        # Prepare all download tasks
        download_tasks = []
        for i in range(images_per_period):
            # Calculate period start and end
            period_start = start_date + (period_duration * i)
            period_end = start_date + (period_duration * (i + 1))
            
            # Format dates for WMS URL
            period_start_str = period_start.strftime('%Y-%m-%dT%H:%M:%SZ')
            period_end_str = period_end.strftime('%Y-%m-%dT%H:%M:%SZ')
            time_range = f"{period_start_str}/{period_end_str}"
            
            # Generate filename and path
            image_filename = f"cinema_{timestamp}_period_{i+1:02d}.png"
            image_path = os.path.join(cinema_dir, image_filename)
            
            # Construct WMS URL
            wms_url = f"{base_wms_url}?" \
                f"SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={layer}" \
                f"&BBOX={bbox}&CRS=EPSG:4326&WIDTH=2500&HEIGHT=2500&FORMAT=image/png" \
                f"&TIME={time_range}&MAXCC={cloud_percentage}"
            
            # Add to download tasks
            download_tasks.append({
                'wms_url': wms_url,
                'image_path': image_path,
                'image_filename': image_filename,
                'period_start': period_start,
                'period_number': i + 1,
                'time_range': time_range
            })
        
        # Download all images using thread pool
        logger.info(f"🎬 Starting threaded cinema downloads for {len(download_tasks)} images")
        start_time = time.time()
        
        # Submit all download tasks to thread pool
        futures = []
        for task in download_tasks:
            logger.info(f"📥 Queuing download for period {task['period_number']}: {task['time_range']}")
            future = wms_executor.submit(download_satellite_image_sync, task['wms_url'], task['image_path'])
            futures.append((future, task))
        
        # Collect results
        images = []
        successful_downloads = 0
        failed_downloads = 0
        
        for future, task in futures:
            try:
                # Wait for download to complete (with timeout)
                success = future.result(timeout=120)  # 2 minute timeout per image
                
                if success:
                    # Create accessible URL for frontend
                    image_url_frontend = f"http://localhost:5000/cinema-images/{task['image_filename']}"
                    
                    # Add to images array
                    images.append({
                        'url': image_url_frontend,
                        'date': task['period_start'].strftime('%Y-%m-%d'),
                        'period': task['period_number']
                    })
                    
                    successful_downloads += 1
                    logger.info(f"✅ Successfully downloaded period {task['period_number']}")
                else:
                    failed_downloads += 1
                    logger.error(f"❌ Failed to download period {task['period_number']}")
                    
            except Exception as e:
                failed_downloads += 1
                logger.error(f"❌ Error downloading period {task['period_number']}: {e}")
        
        end_time = time.time()
        duration = end_time - start_time
        logger.info(f"🎬 Threaded cinema downloads completed in {duration:.2f} seconds")
        logger.info(f"✅ Successful: {successful_downloads}, ❌ Failed: {failed_downloads}")
        
        if not images:
            return jsonify({
                'success': False,
                'error': 'Failed to download any images for the time series'
            }), 500
        
        logger.info(f"Successfully downloaded {len(images)} images for cinema series")
        
        return jsonify({
            'success': True,
            'images': images,
            'layer': layer,
            'total_periods': images_per_period,
            'downloaded_images': len(images),
            'date_range': f"{start_date_str} to {end_date_str}",
            'message': f'Successfully generated time series with {len(images)} images'
        })
        
    except Exception as e:
        logger.error(f"Error in cinema generation endpoint: {e}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

# Serve static files from cinema-images directory
@app.route('/cinema-images/<filename>')
def serve_cinema_image(filename):
    """Serve cinema images."""
    try:
        cinema_dir = os.path.join(os.path.dirname(__file__), 'cinema-images')
        return send_from_directory(cinema_dir, filename)
    except Exception as e:
        logger.error(f"Error serving cinema image {filename}: {e}")
        return jsonify({
            'success': False,
            'error': 'Image not found'
        }), 404

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'success': False,
        'error': 'Endpoint not found'
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'success': False,
        'error': 'Internal server error'
    }), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)