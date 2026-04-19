import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabaseClient'

export async function login(email: string, password: string): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error
  if (!data.session) {
    throw new Error(
      'No session returned. If email confirmation is required, confirm your email first.',
    )
  }

  return data.session
}
