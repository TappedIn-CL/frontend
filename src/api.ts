import axios from 'axios'
import { supabase } from './services/supabaseClient'

const api = axios.create({
  baseURL: 'http://localhost:8000',
})

export type EventResponse = {
  id: string
  title: string
  date: string
  cost: number
  description: string | null
  location: string | null
  category: string | null
  created_at: string
}

export type EventFilterParams = {
  q?: string
  category?: string
  priceMin?: number
  priceMax?: number
  freeOnly?: boolean
  dateFrom?: string | null
  dateTo?: string | null
}

api.interceptors.request.use(async (config) => {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`
  }
  return config
})

export default api

export async function listEvents(filters: EventFilterParams = {}) {
  const params = new URLSearchParams()

  if (filters.q?.trim()) params.set('q', filters.q.trim())
  if (filters.category && filters.category !== 'All') params.set('category', filters.category)
  if (typeof filters.priceMin === 'number') params.set('price_min', String(filters.priceMin))
  if (typeof filters.priceMax === 'number') params.set('price_max', String(filters.priceMax))
  if (filters.freeOnly) params.set('free_only', 'true')
  if (filters.dateFrom) params.set('date_from', filters.dateFrom)
  if (filters.dateTo) params.set('date_to', filters.dateTo)

  const { data } = await api.get<EventResponse[]>('/events', { params })
  return data
}
