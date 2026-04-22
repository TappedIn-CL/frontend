import axios from 'axios'
import { supabase } from './services/supabaseClient'

const api = axios.create({
  baseURL: 'http://localhost:8000',
})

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
