#!/usr/bin/env python3
"""
Comprehensive test script to verify all threading performance improvements.
Tests all previously blocking endpoints to ensure they now use threading.
"""

import requests
import time
import json
import threading
from concurrent.futures import ThreadPoolExecutor
import statistics

# Configuration
FLASK_API_URL = "http://localhost:5000"
TEST_REQUESTS = 2  # Number of concurrent requests per endpoint

def test_endpoint(endpoint_name, url, test_data, timeout=180):
    """Test a single endpoint and measure time."""
    print(f"🧪 Testing {endpoint_name}")
    start_time = time.time()
    
    try:
        if test_data:
            response = requests.post(url, json=test_data, timeout=timeout)
        else:
            response = requests.get(url, timeout=timeout)
        
        end_time = time.time()
        duration = end_time - start_time
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success'):
                print(f"✅ {endpoint_name} completed in {duration:.2f} seconds")
                return duration
            else:
                print(f"❌ {endpoint_name} failed: {result.get('error', 'Unknown error')}")
                return None
        else:
            print(f"❌ {endpoint_name} HTTP error: {response.status_code}")
            return None
            
    except requests.exceptions.Timeout:
        print(f"⏰ {endpoint_name} timed out after {timeout} seconds")
        return None
    except Exception as e:
        print(f"❌ {endpoint_name} error: {e}")
        return None

def create_test_data():
    """Create test data for different endpoints."""
    return {
        'comparison': {
            'url': f"{FLASK_API_URL}/api/comparison/download",
            'data': {
                "layer": "NDVI-L2A",
                "date1": "2024-01-01T00:00:00Z",
                "endDate1": "2024-01-02T00:00:00Z",
                "date2": "2024-01-15T00:00:00Z",
                "endDate2": "2024-01-16T00:00:00Z",
                "bbox": "-0.5,44.5,0.5,45.5",
                "cloudPercentage": 20
            },
            'timeout': 180
        },
        'cinema': {
            'url': f"{FLASK_API_URL}/api/cinema/generate",
            'data': {
                "layer": "NDVI-L2A",
                "startDate": "2024-01-01T00:00:00Z",
                "endDate": "2024-01-05T00:00:00Z",
                "bbox": "-0.5,44.5,0.5,45.5",
                "cloudPercentage": 20,
                "imagesPerPeriod": 3
            },
            'timeout': 300
        },
        'satellite_analysis': {
            'url': f"{FLASK_API_URL}/api/vision/analyze_satellite",
            'data': {
                "wms_url": "https://sh.dataspace.copernicus.eu/ogc/wms/3bd4722b-13ea-4bab-9825-4f5f4f71240c?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=NDVI-L2A&BBOX=-0.5,44.5,0.5,45.5&CRS=EPSG:4326&WIDTH=500&HEIGHT=500&FORMAT=image/png&TIME=2024-01-01T00:00:00Z/2024-01-02T00:00:00Z&MAXCC=20",
                "layer": "NDVI",
                "date_range": "Jan 1, 2024 to Jan 2, 2024",
                "cloud_coverage": "20%",
                "location_name": "Test Area",
                "address_details": {}
            },
            'timeout': 120
        },
        'vision_chat': {
            'url': f"{FLASK_API_URL}/api/vision/chat",
            'data': {
                "message": "What is NDVI and how is it used in satellite imagery analysis?"
            },
            'timeout': 60
        },
        'indices': {
            'url': f"{FLASK_API_URL}/api/indices",
            'data': None,
            'timeout': 10
        }
    }

def test_concurrent_endpoint(endpoint_name, config):
    """Test multiple concurrent requests for a single endpoint."""
    print(f"\n🚀 Testing {TEST_REQUESTS} concurrent requests for {endpoint_name}")
    print("=" * 60)
    
    # Measure total time for all requests
    total_start_time = time.time()
    
    # Run requests concurrently
    with ThreadPoolExecutor(max_workers=TEST_REQUESTS) as executor:
        # Submit all requests
        futures = [
            executor.submit(
                test_endpoint, 
                f"{endpoint_name} #{i+1}", 
                config['url'], 
                config['data'], 
                config['timeout']
            ) 
            for i in range(TEST_REQUESTS)
        ]
        
        # Collect results
        durations = []
        for future in futures:
            duration = future.result()
            if duration:
                durations.append(duration)
    
    total_end_time = time.time()
    total_duration = total_end_time - total_start_time
    
    # Analyze results
    print("\n" + "=" * 60)
    print(f"📊 {endpoint_name.upper()} PERFORMANCE ANALYSIS")
    print("=" * 60)
    
    if durations:
        avg_individual_time = statistics.mean(durations)
        max_individual_time = max(durations)
        min_individual_time = min(durations)
        
        print(f"✅ Successful requests: {len(durations)}/{TEST_REQUESTS}")
        print(f"📈 Average individual request time: {avg_individual_time:.2f} seconds")
        print(f"📈 Max individual request time: {max_individual_time:.2f} seconds")
        print(f"📈 Min individual request time: {min_individual_time:.2f} seconds")
        print(f"⏱️  Total time for all requests: {total_duration:.2f} seconds")
        
        # Calculate threading efficiency
        if len(durations) > 1:
            sequential_time = sum(durations)
            efficiency = (sequential_time / total_duration) * 100
            print(f"🚀 Threading efficiency: {efficiency:.1f}% (faster than sequential)")
            
            if efficiency > 150:
                print("🎉 EXCELLENT: Threading is working very well!")
            elif efficiency > 100:
                print("✅ GOOD: Threading is providing performance improvement")
            else:
                print("⚠️  WARNING: Threading may not be working optimally")
        
        return {
            'endpoint': endpoint_name,
            'successful_requests': len(durations),
            'avg_time': avg_individual_time,
            'total_time': total_duration,
            'efficiency': (sum(durations) / total_duration * 100) if len(durations) > 1 else 100
        }
    else:
        print("❌ No requests completed successfully")
        return {
            'endpoint': endpoint_name,
            'successful_requests': 0,
            'avg_time': 0,
            'total_time': total_duration,
            'efficiency': 0
        }

def main():
    """Main test function."""
    print("🧪 COMPREHENSIVE THREADING PERFORMANCE TEST")
    print("Testing all endpoints to verify threading implementation...")
    print()
    
    # Check if Flask API is running
    try:
        response = requests.get(f"{FLASK_API_URL}/api/health", timeout=5)
        if response.status_code != 200:
            print("❌ Flask API is not responding correctly")
            return
    except Exception as e:
        print(f"❌ Cannot connect to Flask API at {FLASK_API_URL}")
        print(f"   Error: {e}")
        print("\n💡 Make sure the Flask API is running: python app.py")
        return
    
    print("✅ Flask API is running")
    print()
    
    # Get test data for all endpoints
    test_configs = create_test_data()
    
    # Test all endpoints
    results = []
    for endpoint_name, config in test_configs.items():
        result = test_concurrent_endpoint(endpoint_name, config)
        results.append(result)
        print("\n" + "=" * 80 + "\n")
    
    # Summary report
    print("🎯 OVERALL PERFORMANCE SUMMARY")
    print("=" * 80)
    
    for result in results:
        if result['successful_requests'] > 0:
            status = "✅ GOOD" if result['efficiency'] > 100 else "⚠️  NEEDS WORK"
            print(f"{result['endpoint']:20} | {result['avg_time']:6.1f}s avg | {result['efficiency']:6.0f}% efficiency | {status}")
        else:
            print(f"{result['endpoint']:20} | {'FAILED':>6} | {'N/A':>6} | ❌ FAILED")
    
    print("\n" + "=" * 80)
    print("🎉 All threading fixes have been tested!")
    print("📈 Higher efficiency percentages indicate better threading performance")
    print("🚀 Efficiency > 100% means requests run in parallel (good!)")

if __name__ == "__main__":
    main()