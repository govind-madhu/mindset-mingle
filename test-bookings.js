// Test script to check bookings API
const testBookingsAPI = async () => {
  try {
    console.log('Testing bookings API...');
    
    const response = await fetch('http://localhost:3000/api/bookings', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('API response not OK:', response.status, response.statusText);
      return;
    }

    const data = await response.json();
    console.log('Bookings API Response:', JSON.stringify(data, null, 2));
    
    if (data.bookings) {
      console.log(`Found ${data.bookings.length} bookings`);
      if (data.bookings.length > 0) {
        console.log('First booking sample:', JSON.stringify(data.bookings[0], null, 2));
      }
    } else {
      console.log('No bookings property in response');
    }
  } catch (error) {
    console.error('Error testing bookings API:', error);
  }
};

testBookingsAPI();
