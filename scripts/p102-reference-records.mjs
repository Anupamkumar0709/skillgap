export const P102_CSV_HEADERS = [
  'Participant ID',
  'Programme',
  'Department',
  'Year',
  'Internship',
  'Training',
  'Group',
  'Platform',
  'Frequency',
  'Weekly hours',
  'Course completed',
  'Applied knowledge',
  'Main reason',
  'Usefulness /5',
  'Subgroup',
  'Platform feedback',
  'Completed IST',
  'Correct /50',
  'Percentage',
  'Rank',
  'Percentile',
  'Communication /10',
  'Problem Solving & Critical Thinking /10',
  'Digital Literacy /10',
  'Teamwork & Collaboration /10',
  'Adaptability & Learning /10',
]

export function parseCsv(content) {
  const source = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  let closedQuote = false

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
        closedQuote = true
      } else {
        field += character
      }
      continue
    }

    if (closedQuote && character !== ',' && character !== '\r' && character !== '\n') {
      throw new Error(`Unexpected character after a quoted CSV field at position ${index}.`)
    }
    if (character === '"' && field === '' && !closedQuote) {
      quoted = true
    } else if (character === ',') {
      row.push(field)
      field = ''
      closedQuote = false
    } else if (character === '\r' || character === '\n') {
      row.push(field)
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      field = ''
      closedQuote = false
      if (character === '\r' && source[index + 1] === '\n') index += 1
    } else {
      field += character
    }
  }

  if (quoted) throw new Error('The CSV ends inside a quoted field.')
  if (field !== '' || row.length) {
    row.push(field)
    if (row.some((value) => value !== '')) rows.push(row)
  }
  return rows
}

function parseBoolean(value, column, participantId) {
  if (value === 'TRUE') return true
  if (value === 'FALSE') return false
  throw new Error(`${participantId}: ${column} must be TRUE or FALSE.`)
}

function parseInteger(value, column, participantId, minimum, maximum = Number.MAX_SAFE_INTEGER) {
  if (!/^\d+$/.test(value)) throw new Error(`${participantId}: ${column} must be an integer.`)
  const number = Number(value)
  if (number < minimum || number > maximum) {
    throw new Error(`${participantId}: ${column} must be between ${minimum} and ${maximum}.`)
  }
  return number
}

function parseDecimal(value, column, participantId, minimum, maximum) {
  if (!/^\d+(\.\d+)?$/.test(value)) throw new Error(`${participantId}: ${column} must be a number.`)
  const number = Number(value)
  if (number < minimum || number > maximum) {
    throw new Error(`${participantId}: ${column} must be between ${minimum} and ${maximum}.`)
  }
  return number
}

export function parseP102Records(content) {
  const [headers, ...rows] = parseCsv(content)
  if (!headers) throw new Error('The CSV is empty.')
  if (headers.length !== P102_CSV_HEADERS.length
    || P102_CSV_HEADERS.some((header, index) => headers[index] !== header)) {
    throw new Error(`The CSV headers must match the P102 assessment export (${P102_CSV_HEADERS.join(', ')}).`)
  }

  const ids = new Set()
  return rows.map((values) => {
    if (values.length !== headers.length) throw new Error('A CSV row has a different number of fields than its header.')
    const source = Object.fromEntries(headers.map((header, index) => [header, values[index]]))
    const participantId = source['Participant ID']
    if (!/^P102-\d{3}$/.test(participantId)) throw new Error(`Invalid participant ID: ${participantId || '(empty)'}.`)
    if (ids.has(participantId)) throw new Error(`Duplicate participant ID: ${participantId}.`)
    ids.add(participantId)

    const score = parseInteger(source['Correct /50'], 'Correct /50', participantId, 0, 50)
    const percentage = parseDecimal(source.Percentage, 'Percentage', participantId, 0, 100)
    if (percentage !== score * 2) throw new Error(`${participantId}: Percentage does not match Correct /50.`)

    return {
      participant_id: participantId,
      programme: source.Programme,
      department: source.Department,
      study_year: parseInteger(source.Year, 'Year', participantId, 1),
      internship: parseBoolean(source.Internship, 'Internship', participantId),
      training: parseBoolean(source.Training, 'Training', participantId),
      study_group: source.Group,
      platform: source.Platform || null,
      frequency: source.Frequency,
      weekly_hours: source['Weekly hours'],
      course_completed: parseBoolean(source['Course completed'], 'Course completed', participantId),
      applied_knowledge: parseBoolean(source['Applied knowledge'], 'Applied knowledge', participantId),
      main_reason: source['Main reason'],
      usefulness: parseInteger(source['Usefulness /5'], 'Usefulness /5', participantId, 1, 5),
      subgroup: source.Subgroup,
      platform_feedback: source['Platform feedback'] || null,
      completed_ist: source['Completed IST'],
      correct_score: score,
      percentage,
      source_rank: parseInteger(source.Rank, 'Rank', participantId, 1),
      source_percentile: parseDecimal(source.Percentile, 'Percentile', participantId, 0, 100),
      communication_score: parseInteger(source['Communication /10'], 'Communication /10', participantId, 0, 10),
      problem_solving_score: parseInteger(source['Problem Solving & Critical Thinking /10'], 'Problem Solving & Critical Thinking /10', participantId, 0, 10),
      digital_literacy_score: parseInteger(source['Digital Literacy /10'], 'Digital Literacy /10', participantId, 0, 10),
      teamwork_score: parseInteger(source['Teamwork & Collaboration /10'], 'Teamwork & Collaboration /10', participantId, 0, 10),
      adaptability_score: parseInteger(source['Adaptability & Learning /10'], 'Adaptability & Learning /10', participantId, 0, 10),
    }
  })
}
