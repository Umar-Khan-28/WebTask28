export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status, expected: true })
}

export function text(value, label) {
  check(typeof value === 'string' && value.trim(), label + ' is required.')
  return value.trim()
}

// Every calendar value is a fixed-width Pakistan local date or minute.
// Lexical order is chronological, independent of server and browser time zones.
export function date(value, label, dateOnly = false) {
  const pattern = dateOnly ? /^\d{4}-\d\d-\d\d$/ : /^\d{4}-\d\d-\d\dT\d\d:\d\d$/
  const message = 'Enter a valid ' + label + '.'
  check(typeof value === 'string' && pattern.test(value), message)
  const d = new Date(value + (dateOnly ? 'T00:00' : '') + 'Z')
  check(
    !isNaN(d) &&
      d.toISOString().startsWith(value) &&
      d.getUTCFullYear() > 0,
    message,
  )
  return value
}

export function state(e, clock) {
  if (e.cancelled) return 'Canceled'
  if (!e.published) return 'Draft'
  if (clock < e.opening) return 'Upcoming'
  return clock < e.closing ? 'Open' : 'Closed'
}

export function configure(f, data) {
  const first = date(data.first, 'first festival date', true)
  check(!f.locked || f.first === first, 'Festival dates are permanently locked after first publication.')
  check(
    f.events.every((e) => e.closing < first + 'T00:00'),
    'This date would invalidate an existing event.',
  )
  f.first = first
  f.title = text(data.title, 'Festival title')
  if (!f.clock) f.clock = date(data.clock, 'initial festival clock')
  else
    check(
      data.clock === undefined || data.clock === f.clock,
      'Use Advance Clock to change the festival time.',
    )
}

function validateWindow(f, candidate) {
  if (!candidate.published || candidate.format !== 'Competition') return
  const points = []
  for (const e of f.events) {
    if (e.owner === candidate.owner && e.published && !e.cancelled && e.format === 'Competition') {
      points.push([e.opening, 1], [e.closing, -1])
    }
  }
  // Close before opening at the same minute, even for future windows.
  points.sort(([a, x], [b, y]) => (a === b ? x - y : a < b ? -1 : 1))
  let count = 0
  for (const [, delta] of points) {
    count += delta
    check(count <= 2, 'You cannot have more than two published competitions open at the same time.', 409)
  }
}

export function changeEvent(f, owner, code, action, input) {
  check(f.clock, 'The administrator must configure the festival first.')
  let e = f.events.find((item) => item.code === code)
  if (action === 'create') {
    check(
      typeof input.code === 'string' && /^[A-Z0-9]+$/.test(input.code),
      'Event Code must contain only uppercase letters and digits.',
    )
    check(!f.events.some((item) => item.code === input.code), 'Event Code already exists.', 409)
    e = { code: input.code, owner, published: false }
    f.events.push(e)
  } else {
    check(e, 'Event not found.', 404)
    check(e.owner === owner, 'Only the owner may change this event.', 403)
    check(!e.cancelled, 'Canceled events cannot be reopened or edited.', 409)
  }
  if (action === 'publish' || action === 'unpublish') {
    check(f.clock < e.opening, 'Publication can only change before opening.')
    check(e.published !== (action === 'publish'), 'Publication status has already changed.', 409)
    e.published = action === 'publish'
    if (e.published) f.locked = true
  } else {
    const restricted = e.published && f.clock >= e.opening
    for (const [key, value] of Object.entries(input)) {
      check(
        ['code', 'title', 'description', 'format', 'capacity', 'fee', 'opening', 'closing'].includes(key),
        'This field cannot be set.',
      )
      check(key !== 'code' || value === e.code, 'Event Code cannot change.')
      check(
        !restricted || ['title', 'description'].includes(key) || value === e[key],
        'Only title and description can change after opening.',
      )
      e[key] = value
    }
    e.title = text(e.title, 'Title')
    e.description = text(e.description, 'Description')
    check(['Workshop', 'Competition'].includes(e.format), 'Choose Workshop or Competition.')
    check(
      Number.isInteger(e.capacity) && e.capacity >= 1 && e.capacity <= 22,
      'Capacity must be a whole number from 1 to 22.',
    )
    check(
      Number.isInteger(e.fee) && e.fee >= 0 && e.fee <= 4000,
      'Entry Fee must be 0 to 4,000 whole rupees.',
    )
    date(e.opening, 'opening time')
    date(e.closing, 'closing time')
    check(e.opening < e.closing, 'Opening Time must be before Closing Time.')
    check(
      e.closing < f.first + 'T00:00',
      'Closing Time must be before midnight at the start of the first festival date.',
    )
  }
  validateWindow(f, e)
}
