import { readFile } from 'node:fs/promises'
import nextEnv from '@next/env'
import { createClient } from '@supabase/supabase-js'
import { parseP102Records } from './p102-reference-records.mjs'

const { loadEnvConfig } = nextEnv
loadEnvConfig(process.cwd())

const csvPath = process.argv[2]
if (!csvPath) {
  throw new Error('Pass the P102 assessment CSV path as the first argument.')
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceRoleKey) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.')
}

const records = parseP102Records(await readFile(csvPath, 'utf8'))
if (!records.length) throw new Error('The P102 assessment CSV contains no participant records.')

const client = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

for (let offset = 0; offset < records.length; offset += 100) {
  const batch = records.slice(offset, offset + 100)
  const { error } = await client.from('p102_reference_records')
    .upsert(batch, { onConflict: 'participant_id' })
  if (error) throw new Error(`Could not upload P102 records: ${error.message}`)
}

const { data, error } = await client.from('p102_reference_records')
  .select('*')
if (error) throw new Error(`Could not verify uploaded P102 records: ${error.message}`)
if (data?.length !== records.length) {
  throw new Error(`Expected ${records.length} P102 records after upload; found ${data?.length ?? 0}.`)
}

const verifiedById = new Map(data.map((record) => [record.participant_id, record]))
for (const record of records) {
  const saved = verifiedById.get(record.participant_id)
  const matches = saved && Object.entries(record).every(([column, expected]) => {
    const actual = saved[column]
    return typeof expected === 'number'
      ? Number(actual) === expected
      : actual === expected
  })
  if (!matches) {
    throw new Error(`P102 upload verification failed for ${record.participant_id}.`)
  }
}

console.log(`Uploaded and verified ${records.length} P102 reference records.`)
