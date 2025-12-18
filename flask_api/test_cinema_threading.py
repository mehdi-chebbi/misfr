#!/usr/bin/env python3
"""
Test script to verify cinema threading performance improvement.
Tests concurrent cinema generation requests to measure total time vs individual request times.
"""

import requests
import time
import json
import threading
from concurrent.futures import ThreadPoolExecutor
import statistics

# Configuration
FLASK_API_URL = "http://localhost:5000"
TEST_REQUESTS = 3  # Number of concurrent requests to test

def create_cinema_request_data():
    """Create test data for cinema generation request."""
    return {
        "layer": "NDVI-L2A",
        "startDate": "2024-01-01T00:00:00Z",
        "endDate": "2024-01-15T00:00:00Z",
        "bbox": "-0.5,44.5,0.5,45.5",  # Small area for faster testing
        "cloudPercentage": 20,
        "imagesPerPeriod": 3  # Reduced for testing
    }

def test_single_cinema_request(request_id):
    """Test a single cinema generation request and measure time."""
    print(f"🎬 Starting cinema request #{request_id}")
    start_time = time.time()
    
    try:
        response = requests.post(
            f"{FLASK_API_URL}/api/cinema/generate",
            json=create_cinema_request_data(),
            timeout=300  # 5 minute timeout
        )
        
        end_time = time.time()
        duration = end_time - start_time
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success'):
                print(f"✅ Request #{request_id} completed in {duration:.2f} seconds")
                print(f"   Downloaded {result.get('downloaded_images', 0)} images")
                return duration
            else:
                print(f"❌ Request #{request_id} failed: {result.get('error', 'Unknown error')}")
                return None
        else:
            print(f"❌ Request #{request_id} HTTP error: {response.status_code}")
            return None
            
    except requests.exceptions.Timeout:
        print(f"⏰ Request #{request_id} timed out after 5 minutes")
        return None
    except Exception as e:
        print(f"❌ Request #{request_id} error: {e}")
        return None

def test_concurrent_cinema_requests():
    """Test multiple concurrent cinema requests."""
    print(f"🚀 Testing {TEST_REQUESTS} concurrent cinema generation requests")
    print("=" * 60)
    
    # Measure total time for all requests
    total_start_time = time.time()
    
    # Run requests concurrently
    with ThreadPoolExecutor(max_workers=TEST_REQUESTS) as executor:
        # Submit all requests
        futures = [executor.submit(test_single_cinema_request, i+1) for i in range(TEST_REQUESTS)]
        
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
    print("📊 PERFORMANCE ANALYSIS")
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
            
            if efficiency > 150:  # 1.5x faster or more
                print("🎉 EXCELLENT: Threading is working very well!")
            elif efficiency > 100:
                print("✅ GOOD: Threading is providing performance improvement")
            else:
                print("⚠️  WARNING: Threading may not be working optimally")
        
        print(f"\n💡 If requests were sequential, total time would be ~{sum(durations):.1f} seconds")
        print(f"💡 With threading, total time was {total_duration:.1f} seconds")
        
    else:
        print("❌ No requests completed successfully")

def main():
    """Main test function."""
    print("🎬 Cinema Threading Performance Test")
    print("Testing if cinema generation uses threading properly...")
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
    
    # Run the concurrent test
    test_concurrent_cinema_requests()

if __name__ == "__main__":
    main()