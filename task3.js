import { check, text, date, state } from './rules.js'

const active = x => ['Confirmed', 'Waiting'].includes(x.status)
const clone = x => structuredClone(x ?? null)
const owner = (e, u) => u.role === 'Organizer' && e.owner === String(u._id)
const uid = u => String(u._id)
const system = { name: 'System', role: 'System' }
const keys = ['Design', 'Execution', 'Impact']
const weights = [45, 20, 35]
const minutes = x => Date.parse(x + 'Z') / 60000
const plus = (x, hours) => new Date((minutes(x) + hours * 60) * 60000).toISOString().slice(0, 16)
const round = (n, d) => Math.floor((2 * n + d) / (2 * d))
const currency = (n, percent) => round(n * percent, 100)
const unique = xs => [...new Set(xs)]
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const int = (n, name, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  check(Number.isSafeInteger(n) && n >= min && n <= max, name + ' must be a whole number from ' + min + ' to ' + max + '.')
  return n
}
const requireRole = (u, r) => check(u.role === r, 'Access denied.', 403)
const by = (xs, key, value, name) => {
  const item = xs.find(x => x[key] === value)
  check(item, name + ' not found.', 404)
  return item
}
const lookup = (f, code) => by(f.events, 'code', code, 'Event')
const allocations = f => f.task3.allocations
const allocation = (f, code) => allocations(f).find(s => s.code === code)
const attendance = (f, code) => f.task3.attendance.find(a => a.code === code)
const publication = (f, code) => f.task3.rankings.find(r => r.code === code)
const current = (f, code) => publication(f, code)?.versions.at(-1)
const invoice = (f, entry) => f.task3.invoices.find(i => i.entry === entry)
const confirmed = (f, code) => (f.entries || []).filter(x => x.code === code && x.status === 'Confirmed')
const overlap = (a, b) => a.day === b.day && a.start < b.end && b.start < a.end
const needed = e => e.capacity * (e.format === 'Competition' ? 5 : 1)
const normalized = x => text(x, 'Reference').toLowerCase()
const paid = i => i.payments.filter(p => p.status === 'Verified').reduce((s, p) => s + p.amount, 0)
const refunded = i => i.refunds.reduce((s, r) => s + r.amount, 0)
const balance = i => i.voided ? 0 : Math.max(0, i.charge - paid(i))
const refundDue = i => i.entitlement - refunded(i)
const settled = i => !!i && !i.voided && balance(i) === 0
const entryOf = (f, id) => by(f.entries || [], 'id', id, 'Entry')
const actor = u => u === system ? system : { id: uid(u), name: u.name, role: u.role }
function audit(f, u, action, code, before, after) {
  f.task3.audit.push({ id: f.task3.audit.length + 1, actor: actor(u), action, code, at: f.clock, before: clone(before), after: clone(after) })
}
function notice(f, recipients, code, action, x = null) {
  const list = (f.notices ??= [])
  for (const to of unique(recipients)) list.push({ id: list.length + 1, to, code, at: f.clock, action, name: x?.name, entry: x?.id, read: false })
}
function makeInvoice(f, x, backfill = false) {
  if (!x.confirmed || invoice(f, x.id)) return
  const e = lookup(f, x.code)
  const discountRate = 2 * minutes(x.confirmed) < minutes(e.opening) + minutes(e.closing) ? 15 : 0
  const charge = currency(e.fee, 100 - discountRate)
  const i = { entry: x.id, code: x.code, payer: x.captain, members: [...x.members], originalFee: e.fee,
    discountRate, discount: e.fee - charge, charge, confirmed: x.confirmed, payments: [], refunds: [], entitlement: 0,
    voided: x.status === 'Withdrawn' }
  if (i.voided) i.voidReason = x.reason || 'Withdrawn before Task 3'
  f.task3.invoices.push(i)
  if (!backfill) audit(f, system, 'Invoice created', x.code, null, { entry: x.id, charge, discountRate, confirmed: x.confirmed })
}
export function ensureTask3(f) {
  if (!f.task3) f.task3 = { venues: [], allocations: [], invoices: [], attendance: [], evaluations: [], rankings: [], appeals: [], audit: [], operations: [] }
  for (const x of f.entries || []) makeInvoice(f, x, true)
  return f.task3
}
export function onConfirmation(f, x) {
  if (!f.task3) ensureTask3(f)
  // A new claim may not yet have been appended to the entry ledger.
  makeInvoice(f, x)
}
export function conflicts(f, code, members) {
  const s = allocation(f, code)
  if (!s) return []
  const hits = []
  for (const other of allocations(f)) {
    if (other.code === code || !overlap(s, other)) continue
    const people = unique(confirmed(f, other.code).flatMap(x => x.members))
    const blocked = members.filter(m => people.includes(m))
    if (blocked.length) hits.push({ code: other.code, members: blocked })
  }
  return hits
}
function voidInvoice(f, x, reason, full, u) {
  const i = invoice(f, x.id)
  if (!i) return false
  const before = clone(i)
  if (!i.voided) i.voidReason = reason
  i.voided = true
  i.entitlement = full ? paid(i) : currency(paid(i), 80)
  for (const p of i.payments) if (p.status === 'Pending') {
    Object.assign(p, { status: 'Voided', resolved: f.clock, reason })
  }
  if (!same(before, i)) audit(f, u || system, 'Invoice voided / refund entitlement', x.code, before, i)
  return !same(before, i)
}
export function onWithdrawal(f, x, org, user) {
  ensureTask3(f)
  voidInvoice(f, x, x.reason || 'Voluntary withdrawal', org, user)
}
export function validateAllocatedEvent(f, e) {
  ensureTask3(f)
  const s = allocation(f, e.code)
  if (!s) return
  check(by(f.task3.venues, 'code', s.venue, 'Venue').seats >= needed(e), 'Venue capacity is insufficient for this event.')
  check(e.format === 'Competition' ? s.judges.length === 3 : s.judges.length === 0, 'The allocated session requires the correct judge assignments.')
}
function manageVenue(f, u, b) {
  requireRole(u, 'Admin')
  const code = text(b.code, 'Venue code')
  const name = text(b.name, 'Venue name')
  const seats = int(b.seats, 'Seat count', 1)
  const v = f.task3.venues.find(x => x.code === code)
  if (b.action === 'createVenue') {
    check(!v, 'Venue code already exists.', 409)
    check(!f.task3.venues.some(x => x.name.toLowerCase() === name.toLowerCase()), 'Venue name already exists.', 409)
    const after = { code, name, seats }
    f.task3.venues.push(after)
    audit(f, u, 'Venue created', null, null, after)
  } else {
    check(v, 'Venue not found.', 404)
    check(!f.task3.venues.some(x => x.code !== code && x.name.toLowerCase() === name.toLowerCase()), 'Venue name already exists.', 409)
    for (const s of allocations(f).filter(x => x.venue === code))
      check(seats >= needed(lookup(f, s.code)), 'Venue reduction conflicts with ' + s.code + '.', 409)
    const before = clone(v)
    Object.assign(v, { name, seats })
    if (same(v, before)) return false
    audit(f, u, 'Venue updated', null, before, v)
  }
}
function allocate(f, u, b, judgeUsers, settle) {
  const e = lookup(f, b.code)
  check(owner(e, u), 'Only the event owner may allocate sessions.', 403)
  check(e.published && !e.cancelled, 'Allocate a published, non-canceled event.')
  const old = allocation(f, e.code)
  check(Number.isInteger(b.version) && b.version === (old?.version || 0), 'Session version is obsolete. Retrieve the current allocation.', 409)
  const venue = by(f.task3.venues, 'code', b.venue, 'Venue')
  check(venue.seats >= needed(e), 'Venue needs at least ' + needed(e) + ' seats.')
  const day = date(b.day, 'festival day', true)
  check(f.first && day >= f.first && day <= plus(f.first + 'T00:00', 48).slice(0, 10), 'Choose one of the three festival days.')
  const valid = x => typeof x === 'string' && /^(?:09|1[0-7]):(?:00|30)$|^18:00$/.test(x)
  check(valid(b.start) && valid(b.end) && b.start < b.end, 'Use positive half-hour or hour sessions between 09:00 and 18:00 PKT.')
  const judges = b.judges === undefined ? old?.judges || [] : b.judges
  check(Array.isArray(judges) && judges.every(j => typeof j === 'string'), 'Choose assigned judges.')
  check(e.format === 'Competition' ? judges.length === 3 && unique(judges).length === 3 && judges.every(j => judgeUsers.some(x => uid(x) === j)) : judges.length === 0, 'Competitions require exactly three distinct registered judges; workshops require none.')
  const candidate = { code: e.code, venue: venue.code, day, start: b.start, end: b.end, judges: [...judges].sort(), version: (old?.version || 0) + 1 }
  const moved = !old || ['venue','day','start','end'].some(k => old[k] !== candidate[k])
  const reassigned = !old || !same(old.judges, candidate.judges)
  check(!attendance(f, e.code) || !moved, 'Attendance has opened; the venue and session are fixed.', 409)
  check(!reassigned || !f.task3.evaluations.some(x => x.code === e.code && x.submissions.length), 'Judge assignments are fixed after the first submitted evaluation.', 409)
  if (!moved && !reassigned) return false
  const affected = []
  const entries = confirmed(f, e.code)
  for (const s of allocations(f)) {
    if (s.code === e.code || !overlap(candidate, s)) continue
    const other = lookup(f, s.code)
    // An allocated event may return to draft before opening. Keep its reservation,
    // but its private event code must not be disclosed to another organizer.
    const label = other.published || other.owner === uid(u) ? s.code : 'Reserved session'
    if (s.venue === candidate.venue) affected.push(label + ' (venue ' + s.venue + ', ' + s.start + '–' + s.end + ')')
    if (s.judges.some(j => candidate.judges.includes(j))) affected.push(label + ' (assigned judge conflict)')
    const members = new Set(confirmed(f, s.code).flatMap(x => x.members))
    for (const x of entries.filter(x => x.members.some(m => members.has(m)))) affected.push(label + ' (conflicts with your entry #' + x.id + ')')
  }
  check(!affected.length, 'Conflicting commitments: ' + affected.join('; '), 409)
  if (old) allocations(f).splice(allocations(f).indexOf(old), 1, candidate)
  else allocations(f).push(candidate)
  audit(f, u, old ? moved ? 'Session moved' : 'Judges reassigned' : 'Session allocated', e.code, old, candidate)
  if (moved) {
    for (const x of entries) notice(f, x.members, e.code, old ? 'Session moved' : 'Session allocated', x)
    settle(f)
  }
}
function payment(f, u, b) {
  const x = entryOf(f, b.entry)
  const i = invoice(f, x.id)
  check(i, 'Invoice not found.', 404)
  if (b.action === 'submitPayment') {
    requireRole(u, 'Participant')
    check(i.payer === uid(u) && x.status === 'Confirmed', 'Only the recorded payer may submit payment for an active confirmation.', 403)
    const ref = text(b.reference, 'Payment reference')
    const refKey = normalized(ref)
    const existing = f.task3.invoices.flatMap(y => y.payments.map(p => ({ p, entry: y.entry }))).find(y => y.p.refKey === refKey)
    check(!existing, 'Payment reference has already been used.', 409)
    check(!i.voided && balance(i) > 0, 'Invoice is already settled or voided.', 409)
    check(!i.payments.some(p => p.status === 'Pending'), 'A payment is already pending.', 409)
    check(b.amount === balance(i), 'Submit the entire outstanding balance.')
    const p = { reference: ref, refKey, amount: b.amount, status: 'Pending', at: f.clock, payer: uid(u) }
    i.payments.push(p)
    audit(f, u, 'Payment submitted', x.code, null, { entry: x.id, ...p })
  } else if (b.action === 'refund') {
    requireRole(u, 'Admin')
    const amount = int(b.amount, 'Refund installment', 1)
    check(amount <= refundDue(i), 'Refund exceeds unpaid entitlement.', 409)
    const prior = clone(i)
    i.refunds.push({ transactionId: text(b.transactionId, 'Transaction ID'), amount, at: f.clock, actor: uid(u) })
    audit(f, u, 'Refund installment', x.code, prior, i)
  } else {
    requireRole(u, 'Admin')
    const p = i.payments.find(p => p.refKey === normalized(b.reference))
    check(p, 'Payment not found.', 404)
    const desired = b.action === 'verifyPayment' ? 'Verified' : 'Rejected'
    if (p.status === desired) return false
    check(p.status === 'Pending' && !i.voided, 'Payment is not awaiting a decision.', 409)
    const before = clone(p)
    const reason = desired === 'Rejected' ? text(b.reason, 'Rejection reason') : ''
    check(desired === 'Rejected' || p.amount === balance(i), 'Payment exceeds or differs from outstanding balance.', 409)
    Object.assign(p, { status: desired, resolved: f.clock, reason, decidedBy: uid(u) })
    audit(f, u, 'Payment ' + desired.toLowerCase(), x.code, { entry: x.id, ...before }, { entry: x.id, ...p })
  }
}
function cancel(f, u, b, settle) {
  requireRole(u, 'Admin')
  const e = lookup(f, b.code)
  if (e.cancelled) return false
  check(e.published && !attendance(f, e.code), 'Only a published event before attendance opens may be canceled.', 409)
  const old = clone(allocation(f, e.code))
  const affectedBefore = (f.entries || []).filter(x=>x.code===e.code).map(x=>({id:x.id,status:x.status,reason:x.reason}))
  const invitesBefore = (f.invites || []).filter(x=>x.code===e.code&&x.status==='Pending').map(x=>({id:x.id,status:x.status}))
  const reason = typeof b.reason === 'string' && b.reason.trim() ? b.reason.trim() : 'Event canceled'
  e.cancelled = { at: f.clock, reason }
  f.task3.allocations = allocations(f).filter(s => s.code !== e.code)
  for (const x of (f.entries || []).filter(x => x.code === e.code)) {
    const i = invoice(f, x.id)
    const affected = active(x)
    if (affected) {
      x.status = 'Withdrawn'; x.reason = reason
    }
    const changed = i && voidInvoice(f, x, reason, true, u)
    if (affected || changed) notice(f, x.members, e.code, 'Event canceled · ' + reason, x)
  }
  for (const i of (f.invites || []).filter(i => i.code === e.code && i.status === 'Pending')) {
    i.status = 'Expired'; i.resolved = f.clock
    notice(f, [i.from, i.to], e.code, 'Invitation expired · event canceled', { name: i.name })
  }
  audit(f, u, 'Event canceled', e.code, { allocation: old, canceled: false, entries:affectedBefore, invitations:invitesBefore }, { allocation: null, canceled: e.cancelled, entries:(f.entries||[]).filter(x=>x.code===e.code).map(x=>({id:x.id,status:x.status,reason:x.reason})), invitations:invitesBefore.map(x=>({id:x.id,status:'Expired'})) })
  settle(f)
}
function attendanceAction(f, u, b) {
  const e = lookup(f, b.code)
  check(owner(e, u), 'Only the event owner may manage attendance.', 403)
  check(e.published && !e.cancelled && allocation(f, e.code), 'Event must be scheduled and not canceled.')
  check(state(e, f.clock) === 'Closed', 'Registration must be closed before attendance opens.')
  let a = attendance(f, e.code)
  if (b.action === 'openAttendance') {
    if (a) return false
    a = { code: e.code, opened: f.clock, final: null, roster: confirmed(f, e.code).flatMap(x => x.members.map(member => ({ entry: x.id, member, decision: null }))) }
    f.task3.attendance.push(a)
    return
  }
  check(a, 'Open attendance first.')
  if (b.action === 'finalizeAttendance') {
    if (a.final) return false
    check(a.roster.every(r => r.decision === 'Present' || r.decision === 'Absent'), 'Every confirmed member must have an attendance decision.')
    check(a.roster.every(r => r.decision !== 'Present' || settled(invoice(f, r.entry))), 'Present members must have fully settled invoices.')
    a.final = f.clock
  } else {
    check(!a.final, 'Attendance is final.', 409)
    const r = a.roster.find(x => x.member === b.member && x.entry === b.entry)
    check(r, 'Member not in the confirmed roster.', 404)
    check(['Present', 'Absent'].includes(b.decision), 'Choose Present or Absent.')
    check(b.decision !== 'Present' || settled(invoice(f, r.entry)), 'Only members of fully settled entries may be present.')
    if (r.decision === b.decision) return false
    r.decision = b.decision
  }
}
function eligibility(f, code) {
  if (lookup(f, code).format !== 'Competition') return []
  const a = attendance(f, code)
  if (!a?.final) return []
  return confirmed(f, code).map(x => {
    const present = a.roster.filter(r => r.entry === x.id && r.decision === 'Present').map(r => r.member)
    const required = Math.ceil(x.members.length * 3 / 4)
    const reason = !present.includes(x.captain) ? 'Captain absent' : present.length < required ? 'Fewer than 75% of the submitted roster present' : ''
    return { entry: x.id, name: x.name, present: present.length, required, eligible: !reason, reason }
  })
}
function evaluation(f, u, b) {
  requireRole(u, 'Judge')
  const e = lookup(f, b.code), s = allocation(f, e.code)
  check(e.format === 'Competition' && !e.cancelled && s?.judges.includes(uid(u)), 'Competition is not assigned to this judge.', 403)
  check(!publication(f, e.code), 'Published evaluations are locked.', 409)
  check(attendance(f, e.code)?.final, 'Attendance must be final.')
  check(eligibility(f, e.code).some(x => x.entry === b.entry && x.eligible), 'Team is not eligible.')
  const draft = b.scores
  check(draft && typeof draft === 'object' && !Array.isArray(draft) && Object.keys(draft).every(k => keys.includes(k)), 'Provide valid Design, Execution and Impact scores.')
  const scores = {}
  for (const key of keys) {
    if (draft[key] === undefined || draft[key] === null || draft[key] === '') {
      check(b.action === 'saveDraft', 'All three scores are required.')
    } else scores[key] = int(draft[key], key + ' score', 0, 100)
  }
  let r = f.task3.evaluations.find(x => x.code === e.code && x.entry === b.entry && x.judge === uid(u))
  if (!r) {
    r = { code: e.code, entry: b.entry, judge: uid(u), draft: null, submissions: [] }
    f.task3.evaluations.push(r)
  }
  if (b.action === 'saveDraft') {
    if (same(r.draft?.scores, scores)) return false
    r.draft = { scores, at: f.clock }
  } else {
    if (same(r.submissions.at(-1)?.scores, scores)) {
      // Submitting the previously certified scores completes an unfinished revision
      // without creating a duplicate version.
      if (r.draft) { r.draft = null; return }
      return false
    }
    r.submissions.push({ version: r.submissions.length + 1, author: uid(u), at: f.clock, scores })
    r.draft = null
  }
}
function rank(rows) {
  return rows.map(r => {
    const total = keys.reduce((n, k, j) => n + r.sums[k] * weights[j], 0)
    return { ...r, total, score: (round(total * 100, 300) / 100).toFixed(2),
      averages: Object.fromEntries(keys.map(k => [k, (round(r.sums[k] * 100, 3) / 100).toFixed(2)])) }
  }).sort((a, b) => b.total - a.total || b.sums.Execution - a.sums.Execution || a.entry - b.entry)
    .map((r, idx) => ({ ...r, rank: idx + 1 }))
}
function publishResults(f, u, b) {
  const e = lookup(f, b.code), s = allocation(f, e.code)
  check(owner(e, u), 'Only the event owner may publish results.', 403)
  check(e.format === 'Competition' && attendance(f, e.code)?.final && s?.judges.length === 3, 'Competition attendance must be final with three assigned judges.')
  if (publication(f, b.code)) return false
  const teams = eligibility(f, b.code).filter(x => x.eligible)
  check(teams.length, 'At least one team must qualify.')
  const rows = teams.map(t => {
    const evaluations = s.judges.map(j => f.task3.evaluations.find(x => x.code === b.code && x.entry === t.entry && x.judge === j)?.submissions.at(-1))
    check(evaluations.every(Boolean), 'Every eligible team needs three submitted evaluations.')
    return { entry: t.entry, name: t.name, sums: Object.fromEntries(keys.map(k => [k, evaluations.reduce((n, v) => n + v.scores[k], 0)])) }
  })
  const first = { version: 1, at: f.clock, actor: uid(u), rows: rank(rows) }
  f.task3.rankings.push({ code: b.code, first: f.clock, closes: plus(f.clock, 18), versions: [first] })
  for (const t of teams) notice(f, entryOf(f, t.entry).members, b.code, 'Results published · version 1', entryOf(f, t.entry))
}
function appeals(f, u, b) {
  const r = publication(f, b.code), v = current(f, b.code)
  check(r && v, 'Results are not published.')
  if (b.action === 'appeal') {
    requireRole(u, 'Participant')
    const x = entryOf(f, b.entry)
    check(x.code === b.code && x.captain === uid(u) && v.rows.some(y => y.entry === x.id), 'Only the recorded captain of a ranked team may appeal.', 403)
    check(f.clock >= r.first && f.clock < r.closes, 'Appeal window is closed.')
    check(!f.task3.appeals.some(y => y.code === b.code && (y.entry === x.id || y.appellant === uid(u))), 'Only one appeal per competition is permitted.', 409)
    check(keys.includes(b.criterion), 'Choose Design, Execution or Impact.')
    const grounds = text(b.grounds, 'Written grounds')
    f.task3.appeals.push({ id: f.task3.appeals.length + 1, code: b.code, entry: x.id, appellant: uid(u), criterion: b.criterion, grounds, at: f.clock, version: v.version, status: 'Pending' })
  } else {
    requireRole(u, 'Admin')
    const a = by(f.task3.appeals, 'id', b.appeal, 'Appeal')
    check(a.code === b.code, 'Appeal is not for this competition.')
    const desired = b.action === 'acceptAppeal' ? 'Accepted' : 'Rejected'
    if (a.status === desired) return false
    check(a.status === 'Pending', 'Appeal has already been ruled on.', 409)
    check(b.version === v.version, 'Ranking version is superseded. Review the current version.', 409)
    const reason = text(b.reason, 'Ruling reason')
    const before = clone(a)
    Object.assign(a, { status: desired, reason, ruledAt: f.clock, ruledBy: uid(u), reviewedVersion: v.version })
    const recipients = new Map([[a.appellant, entryOf(f, a.entry)]])
    if (desired === 'Accepted') {
      const score = int(b.score, 'Certified score', 0, 100)
      const source = by(v.rows, 'entry', a.entry, 'Ranked team')
      check(score * 3 !== source.sums[a.criterion], 'Certified score must differ from the current criterion average.')
      a.priorAverage = source.sums[a.criterion] / 3; a.certifiedScore = score
      const rows = v.rows.map(x => ({ entry: x.entry, name: x.name, sums: { ...x.sums, ...(x.entry === a.entry ? { [a.criterion]: score * 3 } : {}) } }))
      const next = { version: v.version + 1, at: f.clock, actor: uid(u), appeal: a.id, rows: rank(rows) }
      r.versions.push(next); a.publishedVersion = next.version
      for (const x of next.rows) {
        const prev = v.rows.find(y => y.entry === x.entry)
        if (x.rank === prev.rank && x.score === prev.score) continue
        const entry = entryOf(f, x.entry)
        for (const member of entry.members) recipients.set(member, entry)
      }
    }
    for (const [member, entry] of recipients) {
      const detail = entry.id === a.entry ? reason : 'Ranking updated'
      notice(f, [member], b.code, 'Appeal ' + desired.toLowerCase() + ' · ' + detail, entry)
    }
    audit(f, u, 'Appeal ' + desired.toLowerCase(), b.code, { appeal: before, ranking: v }, { appeal: a, ranking: current(f, b.code) })
  }
}
const stable = x => x && typeof x === 'object' ? Array.isArray(x) ? x.map(stable) : Object.fromEntries(Object.keys(x).sort().map(k => [k, stable(x[k])])) : x
export function taskAction(f, u, b, judgeUsers, settle) {
  ensureTask3(f)
  check(f.clock, 'Festival must be configured.')
  const transactionId = b.transactionId === undefined ? null : text(b.transactionId, 'Transaction ID')
  check(b.action !== 'refund' || transactionId, 'Refund transaction ID is required.')
  const fingerprint = transactionId ? JSON.stringify(stable({ user: uid(u), body: { ...b, transactionId } })) : null
  if (transactionId) {
    const prior = f.task3.operations.find(x => x.id === transactionId)
    if (prior) {
      check(prior.fingerprint === fingerprint, 'Transaction ID was already used for a different operation.', 409)
      return false
    }
  }
  let result
  if (['createVenue','editVenue'].includes(b.action)) result = manageVenue(f, u, b)
  else if (b.action === 'allocate') result = allocate(f, u, b, judgeUsers, settle)
  else if (['submitPayment','verifyPayment','rejectPayment','refund'].includes(b.action)) result = payment(f, u, b)
  else if (b.action === 'cancelEvent') result = cancel(f, u, b, settle)
  else if (['openAttendance','markAttendance','finalizeAttendance'].includes(b.action)) result = attendanceAction(f, u, b)
  else if (['saveDraft','submitEvaluation'].includes(b.action)) result = evaluation(f, u, b)
  else if (b.action === 'publishResults') result = publishResults(f, u, b)
  else if (['appeal','acceptAppeal','rejectAppeal'].includes(b.action)) result = appeals(f, u, b)
  else check(false, 'Unknown Task 3 action.')
  if (result === false && !transactionId) return false
  if (transactionId) f.task3.operations.push({ id: transactionId, fingerprint, at: f.clock })
}
const statement = i => ({ ...clone(i), verified: paid(i), balance: balance(i), refunded: refunded(i), refundDue: refundDue(i), settled: settled(i), payments: i.payments.map(({refKey,...p})=>p) })
export function taskView(f, me, events, judgeUsers) {
  const t = ensureTask3(f), id = me && uid(me), admin = me?.role === 'Admin', org = me?.role === 'Organizer', participant = me?.role === 'Participant', judge = me?.role === 'Judge'
  const ids = new Set()
  const publicVersions = t.rankings.map(r => ({ code: r.code, first: r.first, closes: r.closes, versions: r.versions.map(v => ({
    version:v.version, at:v.at, rows:v.rows.map(x => {
      const mine = participant && entryOf(f, x.entry).members.includes(id)
      return { entry:x.entry, name:x.name, rank:x.rank, score:x.score, ...(mine || admin ? { averages:x.averages } : {}) }
    })
  })) }))
  for (const e of events) {
    const s = allocation(f, e.code)
    const claims = (f.entries || []).filter(x => x.code === e.code)
    e.occupied = claims.filter(x=>x.status==='Confirmed').length
    e.free = e.cancelled ? 0 : e.capacity - e.occupied
    e.waiting = claims.filter(x => x.status === 'Waiting').length
    if (s) e.session = { code:s.code, venue:s.venue, day:s.day, start:s.start, end:s.end, ...(e.own || admin ? {version:s.version,judges:s.judges} : {}) }
    if (e.own || admin) e.attendanceState = attendance(f, e.code)?.final ? 'Final' : attendance(f, e.code) ? 'Open' : 'Not opened'
  }
  const data = { venues:t.venues, rankings:publicVersions }
  if (participant || admin) {
    data.invoices = t.invoices.filter(i => admin || i.members.includes(id)).map(statement)
    data.appeals = t.appeals.filter(a => admin || entryOf(f, a.entry).members.includes(id))
  }
  if (participant) {
    data.eligibility = f.events.flatMap(e => eligibility(f,e.code).filter(x=>entryOf(f,x.entry).members.includes(id)).map(x=>({...x,code:e.code})))
    data.attendance = t.attendance.flatMap(a=>a.roster.filter(x=>x.member===id).map(x=>({...x,code:a.code,final:a.final})))
  }
  if (admin) {
    data.audit = t.audit
    data.report = f.events.map(e => {
      const entries=(f.entries||[]).filter(x=>x.code===e.code).map(x=>({id:x.id,status:x.status}))
      const invoices=t.invoices.filter(i=>i.code===e.code).map(statement)
      const receipts=invoices.reduce((n,i)=>n+i.verified,0), refundsPaid=invoices.reduce((n,i)=>n+i.refunded,0)
      return {code:e.code, organizer:e.owner, entries, invoices, statusCounts:Object.fromEntries(['Confirmed','Waiting','Withdrawn','Expired'].map(s=>[s,entries.filter(x=>x.status===s).length])),receipts,refundsPaid,refundsOutstanding:invoices.reduce((n,i)=>n+i.refundDue,0),netCash:receipts-refundsPaid}
    })
  }
  if (org) {
    data.judges = judgeUsers.map(j=>({id:uid(j),name:j.name,email:j.email}))
    data.owned = events.filter(e=>e.own).map(e => {
      const a = attendance(f,e.code), eligible = eligibility(f,e.code), s = allocation(f,e.code)
      a?.roster.forEach(r=>ids.add(r.member))
      return { code:e.code, attendance:a && {...a,roster:a.roster.map(x=>({...x,settled:settled(invoice(f,x.entry))}))}, eligible:eligible.map(x=>({...x,submitted:(s?.judges||[]).filter(j=>t.evaluations.some(v=>v.code===e.code&&v.entry===x.entry&&v.judge===j&&v.submissions.length)).length})), judgeFixed:t.evaluations.some(v=>v.code===e.code&&v.submissions.length) }
    })
  }
  if (judge) data.assigned = allocations(f).filter(s=>s.judges.includes(id) && lookup(f,s.code).published && !lookup(f,s.code).cancelled).map(s=>({ code:s.code, venue:s.venue, day:s.day, start:s.start,end:s.end,
    attendanceFinal:!!attendance(f,s.code)?.final, eligible:eligibility(f,s.code).filter(x=>x.eligible),
    evaluations:t.evaluations.filter(x=>x.code===s.code&&x.judge===id), published:!!publication(f,s.code) }))
  return {data,ids:[...ids]}
}
