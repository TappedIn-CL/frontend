import {
  createContext,
  useContext,
  useState,
  useRef,
  type ReactNode,
  useCallback,
} from 'react'

export type Coordinates = {
  lat: number
  lng: number
}

// Denial/error fallback for the agent query path — UCLA campus. Distinct from
// the map-center default (LA_CENTER) so the two intents never get conflated.
export const UCLA_COORDS: Coordinates = { lat: 34.0689, lng: -118.4452 }

export type GeolocationError = 'permission-denied' | 'unavailable' | 'timeout' | 'unknown'

export type LocationContextValue = {
  coordinates: Coordinates | null
  isLoading: boolean
  error: GeolocationError | null
  // Resolves with usable coordinates: real coords on success, UCLA on
  // denial/unavailable/timeout. Never rejects, so callers can use the return
  // value directly without waiting on React state to settle.
  requestLocation: () => Promise<Coordinates>
}

const LocationContext = createContext<LocationContextValue | null>(null)

export function LocationProvider({ children }: { children: ReactNode }) {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<GeolocationError | null>(null)

  // Refs let requestLocation stay identity-stable (empty deps) while reading
  // the latest settled outcome — so consumers' effects don't re-fire and so
  // we can short-circuit without a stale-closure read of state.
  const coordsRef = useRef<Coordinates | null>(null)
  const deniedRef = useRef(false)

  const requestLocation = useCallback(async (): Promise<Coordinates> => {
    // Already have real coords — reuse, never re-prompt.
    if (coordsRef.current) return coordsRef.current
    // Permission was denied earlier — fall back to UCLA, never re-prompt.
    if (deniedRef.current) return UCLA_COORDS

    // Skip if geolocation API is not available
    if (!navigator.geolocation) {
      setError('unavailable')
      console.warn('Geolocation API not available')
      return UCLA_COORDS
    }

    setIsLoading(true)
    setError(null)

    return new Promise<Coordinates>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          const coords = { lat: latitude, lng: longitude }
          coordsRef.current = coords
          setCoordinates(coords)
          setIsLoading(false)
          console.log('User location obtained:', coords)
          resolve(coords)
        },
        (geolocationError) => {
          setIsLoading(false)

          // Map browser geolocation errors to our error types
          if (geolocationError.code === geolocationError.PERMISSION_DENIED) {
            deniedRef.current = true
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

          // Always resolve with usable coords; UCLA is the denial/error fallback.
          // coordinates state stays null so the map UI keeps real-vs-missing
          // semantics and never displays UCLA as "your location".
          resolve(UCLA_COORDS)
        },
        {
          enableHighAccuracy: false, // Lower accuracy to reduce privacy concerns
          timeout: 5000,
          maximumAge: 300000, // Cache location for 5 minutes
        }
      )
    })
  }, [])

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
