// Test script for Cinema API endpoint
const testCinemaAPI = async () => {
  const testData = {
    layer: 'NDVI-L2A',
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-01-31T00:00:00Z',
    bbox: '30.0,-10.0,40.0,0.0', // Example bbox for testing
    cloudPercentage: 20,
    imagesPerPeriod: 5
  };

  try {
    console.log('Testing Cinema API...');
    console.log('Request data:', testData);
    
    const response = await fetch('http://localhost:5000/api/cinema/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    const data = await response.json();
    console.log('Response:', data);

    if (data.success) {
      console.log('✅ Cinema API working correctly!');
      console.log(`Generated ${data.images.length} images`);
      console.log('Image URLs:');
      data.images.forEach((img, index) => {
        console.log(`  ${index + 1}. ${img.url} (Period ${img.period})`);
      });
    } else {
      console.error('❌ Cinema API failed:', data.error);
    }
  } catch (error) {
    console.error('❌ Error testing Cinema API:', error);
  }
};

// Run the test
testCinemaAPI();