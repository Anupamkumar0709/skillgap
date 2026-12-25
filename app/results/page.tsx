import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'

export default async function ResultsIndexPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data, error } = await dynamicSupabase(supabase).from('assessments')
    .select('id').eq('user_id', user.id).eq('status', 'completed')
    .order('completed_at', { ascending: false }).limit(1).maybeSingle()
  throwOnError(error)
  if (!data) redirect('/dashboard')
  redirect(`/results/${(data as { id: string }).id}`)
}