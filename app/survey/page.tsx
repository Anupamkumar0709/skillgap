import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import DigitalLearningSurvey from '@/components/DigitalLearningSurvey'

export default async function SurveyPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('consent_given').eq('id', user.id).maybeSingle()
  if (!profile?.consent_given) redirect('/dashboard')

  return <DigitalLearningSurvey />
}