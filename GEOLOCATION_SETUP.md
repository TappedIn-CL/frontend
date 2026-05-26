# Geolocation Implementation

## Overview
User location (lat/lng) is automatically requested on app load and when the map page opens. Location is stored in the `LocationContext` and available throughout the app for proximity filtering.

## Setup

### Provider
The `LocationProvider` is already wrapped in `main.tsx` around the entire app.

### Usage in Components

```tsx
import { useLocation } from '@/context/LocationContext'

function MyComponent() {
  const { coordinates, isLoading, error, requestLocation } = useLocation()

  if (isLoading) return <p>Getting your location...</p>
  
  if (error) {
    return (
      <p>Location error: {error}</p>
      // Handle: 'permission-denied', 'unavailable', 'timeout', 'unknown'
    )
  }

  if (coordinates) {
    // Use coordinates for proximity filtering
    const { lat, lng } = coordinates
    // Pass to API: await fetchNearbyEvents(lat, lng)
  }

  return null
}
```

## Using with API Calls

### Example: Add proximity filtering to backend endpoints

```tsx
import { useLocation } from '@/context/LocationContext'
import { fetchForYouEvents } from '@/services/eventsApi'

function ForYouPage() {
  const { coordinates } = useLocation()

  useEffect(() => {
    // Backend should accept optional query params
    fetchForYouEvents({ 
      lat: coordinates?.lat, 
      lng: coordinates?.lng 
    })
  }, [coordinates])

  return null
}
```

### Backend API Integration

Add these optional query parameters to relevant endpoints:

```
GET /for-you?lat=34.05&lng=-118.24&radius_km=10
GET /events?lat=34.05&lng=-118.24&radius_km=10
POST /search?lat=34.05&lng=-118.24
```

## Error Handling

The context handles these error states gracefully:

- `permission-denied`: User rejected geolocation permission
- `unavailable`: Device/browser cannot determine location
- `timeout`: Request took too long (5 second timeout)
- `unknown`: Unknown error from geolocation API

Components should display user-friendly messages for each error type.

## Location Caching

- Locations are cached for **5 minutes** to reduce API calls
- Users can manually refresh by calling `requestLocation()` again
- Map page automatically refreshes location when opened

## Privacy & Security

- `enableHighAccuracy: false` is used to reduce privacy concerns
- Location is only sent to your own backend (CORS-protected)
- Users must grant explicit permission in browser

## Files

- Context: `src/context/LocationContext.tsx`
- Usage: `src/pages/Map.tsx` (example)
- Setup: `src/main.tsx`
