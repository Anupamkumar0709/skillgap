'use server'

import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase } from '@/lib/supabase/dynamic'
import { revalidatePath } from 'next/cache'

export async function recordConsent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Please sign in to record consent.' }

  const db = dynamicSupabase(supabase)
  const { error } = await db.from('profiles').update({
    consent_given: true,
    consent_given_at: new Date().toISOString(),
    consent_version: '2026-10-26',
  }).eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard')
  return { error: null }
}