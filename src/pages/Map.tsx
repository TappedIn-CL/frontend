import { useEffect } from 'react'
import { useLocation } from '../context/LocationContext'

function MapPage() {
  const { requestLocation, coordinates, error, isLoading } = useLocation()

  // Request/refresh location when map page opens
  useEffect(() => {
    requestLocation()
  }, [requestLocation])

  // Placeholder map implementation
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Map View</h1>
      
      {isLoading && <p className="text-gray-500">Getting your location...</p>}
      
      {error && (
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg max-w-md">
          <p className="font-semibold text-yellow-900">Location Access Issue</p>
          {error === 'permission-denied' && (
            <p className="text-sm text-yellow-700 mt-1">
              Location permission was denied. Check your browser settings to enable location access.
            </p>
          )}
          {error === 'unavailable' && (
            <p className="text-sm text-yellow-700 mt-1">
              Location is unavailable. Please check your device settings.
            </p>
          )}
          {error === 'timeout' && (
            <p className="text-sm text-yellow-700 mt-1">
              Location request timed out. Please try again.
            </p>
          )}
          {error === 'unknown' && (
            <p className="text-sm text-yellow-700 mt-1">
              An error occurred while getting your location.
            </p>
          )}
        </div>
      )}
      
      {coordinates && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            📍 Your location: {coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}
          </p>
        </div>
      )}
    </div>
  )
}

export default MapPage

