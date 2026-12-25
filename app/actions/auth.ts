'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase } from '@/lib/supabase/dynamic'
import { authEmailForLoginId, isValidLoginId, normalizeLoginId } from '@/lib/auth-credentials'
import { redirect } from 'next/navigation'

export async function createAccount(loginId: string, password: string) {
  const normalizedId = normalizeLoginId(loginId)
  if (!isValidLoginId(normalizedId)) {
    return { error: 'ID must be 3-32 characters: letters, numbers, underscores, or hyphens.' }
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return { error: 'Password must be between 8 and 128 characters.' }
  }

  const admin = createAdminClient()
  const { data, error: createError } = await admin.auth.admin.createUser({
    email: authEmailForLoginId(normalizedId),
    password,
    email_confirm: true,
    user_metadata: { full_name: normalizedId },
  })
  if (createError || !data.user) {
    return { error: createError?.message ?? 'Unable to create the account.' }
  }

  const { error: profileError } = await dynamicSupabase(admin as never).from('profiles')
    .update({ login_id: normalizedId }).eq('id', data.user.id)
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id)
    return { error: 'Unable to save the account ID. Please try another ID.' }
  }

  const supabase = await createClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: authEmailForLoginId(normalizedId),
    password,
  })
  if (signInError) {
    await admin.auth.admin.deleteUser(data.user.id)
    return { error: 'Account created but automatic sign-in failed. Please try logging in.' }
  }

  return { error: null }
}

export async function loginWithId(loginId: string, password: string) {
  const normalizedId = normalizeLoginId(loginId)
  if (!isValidLoginId(normalizedId) || typeof password !== 'string' || password.length === 0) {
    return { error: 'Enter a valid ID and password.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: authEmailForLoginId(normalizedId),
    password,
  })
  return { error: error ? 'Invalid ID or password.' : null }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
