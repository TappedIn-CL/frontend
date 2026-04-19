import { supabase } from './supabaseClient'

export async function register(
  email: string,
  username: string,
  password: string,
) {
  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin,
      data: { username },
    },
  })

  if (signUpError) throw signUpError
}
