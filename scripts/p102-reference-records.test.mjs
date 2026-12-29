import test from 'node:test'
import assert from 'node:assert/strict'
import { P102_CSV_HEADERS, parseCsv, parseP102Records } from './p102-reference-records.mjs'

function csvRow(overrides = {}) {
  const values = {
    'Participant ID': 'P102-001',
    Programme: 'BA Economics',
    Department: 'Economics',
    Year: '1',
    Internship: 'FALSE',
    Training: 'FALSE',
    Group: 'Group B',
    Platform: '',
    Frequency: 'Never',
    'Weekly hours': '0 hours',
    'Course completed': 'FALSE',
    'Applied knowledge': 'FALSE',
    'Main reason': 'Other',
    'Usefulness /5': '5',
    Subgroup: 'Non-user; Non-certified learner',
    'Platform feedback': '',
    'Completed IST': '01-12-2026 17:36',
    'Correct /50': '36',
    Percentage: '72',
    Rank: '125',
    Percentile: '49.2',
    'Communication /10': '8',
    'Problem Solving & Critical Thinking /10': '7',
    'Digital Literacy /10': '7',
    'Teamwork & Collaboration /10': '7',
    'Adaptability & Learning /10': '7',
    ...overrides,
  }
  return P102_CSV_HEADERS.map((header) => values[header]).join(',')
}

test('parses escaped quotes, embedded commas, and quoted line breaks', () => {
  assert.deepEqual(parseCsv('first,second\r\none,"two, ""quoted""\nlines"\r\n'), [
    ['first', 'second'],
    ['one', 'two, "quoted"\nlines'],
  ])
})

test('maps P102 records and keeps empty platform values null', () => {
  const [record] = parseP102Records(`\uFEFF${P102_CSV_HEADERS.join(',')}\r\n${csvRow()}\r\n`)
  assert.equal(record.participant_id, 'P102-001')
  assert.equal(record.correct_score, 36)
  assert.equal(record.platform, null)
  assert.equal(record.communication_score, 8)
})

test('rejects score-percentage inconsistencies and duplicate participant IDs', () => {
  const header = P102_CSV_HEADERS.join(',')
  assert.throws(
    () => parseP102Records(`${header}\n${csvRow({ Percentage: '71' })}`),
    /Percentage does not match Correct \/50/,
  )
  assert.throws(
    () => parseP102Records(`${header}\n${csvRow()}\n${csvRow()}`),
    /Duplicate participant ID/,
  )
})

test('rejects unterminated quoted CSV fields', () => {
  assert.throws(() => parseCsv('a,b\n1,"unfinished'), /ends inside a quoted field/)
})
