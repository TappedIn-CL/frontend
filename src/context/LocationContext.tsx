import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  useCallback,
} from 'react'

export type Coordinates = {
  lat: number
  lng: number
}

export type GeolocationError = 'permission-denied' | 'unavailable' | 'timeout' | 'unknown'

export type LocationContextValue = {
  coordinates: Coordinates | null
  isLoading: boolean
  error: GeolocationError | null
  requestLocation: () => Promise<void>
}

const LocationContext = createContext<LocationContextValue | null>(null)

const DEFAULT_COORDINATES: Coordinates = { lat: 34.0522, lng: -118.2437 } // Los Angeles

export function LocationProvider({ children }: { children: ReactNode }) {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<GeolocationError | null>(null)

  const requestLocation = useCallback(async () => {
    // Skip if geolocation API is not available
    if (!navigator.geolocation) {
      setError('unavailable')
      console.warn('Geolocation API not available')
      return
    }

    setIsLoading(true)
    setError(null)

    return new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          setCoordinates({ lat: latitude, lng: longitude })
          setIsLoading(false)
          console.log('User location obtained:', { lat: latitude, lng: longitude })
          resolve()
        },
        (geolocationError) => {
          setIsLoading(false)

          // Map browser geolocation errors to our error types
          if (geolocationError.code === geolocationError.PERMISSION_DENIED) {
            setError('permission-denied')
            console.warn('User denied geolocation permission')
          } else if (geolocationError.code === geolocationError.POSITION_UNAVAILABLE) {
            setError('unavailable')
            console.warn('Geolocation position unavailable')
          } else if (geolocationError.code === geolocationError.TIMEOUT) {
            setError('timeout')
            console.warn('Geolocation request timed out')
          } else {
            setError('unknown')
            console.warn('Unknown geolocation error:', geolocationError.message)
          }

          resolve()
        },
        {
          enableHighAccuracy: false, // Lower accuracy to reduce privacy concerns
          timeout: 5000,
          maximumAge: 300000, // Cache location for 5 minutes
        }
      )
    })
  }, [])

  // Request location on app load
  useEffect(() => {
    requestLocation()
  }, [requestLocation])

  const value: LocationContextValue = {
    coordinates,
    isLoading,
    error,
    requestLocation,
  }

  return (
    <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
  )
}

export function useLocation() {
  const context = useContext(LocationContext)
  if (!context) {
    throw new Error('useLocation must be used within LocationProvider')
  }
  return context
}
