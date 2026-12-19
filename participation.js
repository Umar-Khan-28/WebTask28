import { check, text, state } from './rules.js'
import { ensureTask3, conflicts, onConfirmation, onWithdrawal } from './task3.js'
const active = (x) => ['Confirmed', 'Waiting'].includes(x.status)
const pending = (i) => i.status === 'Pending'
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const rank = (x) => 'ACB'.indexOf(x.division)
const order = (a, b) => rank(a) - rank(b) || a.id - b.id
function ledger(f) {
  ensureTask3(f)
  const entries = (f.entries ??= [])
  const teams = (f.teams ??= [])
  const invites = (f.invites ??= [])
  const notices = (f.notices ??= [])
  const used = new Map()
  const count = (id) => used.get(id) || 0
  const change = (x, n) => x.members.forEach((id) => used.set(id, count(id) + n))
  for (const x of entries) if (x.status === 'Confirmed') change(x, 1)
  const blockers = (x) => x.members.filter((id) => count(id) >= 4)
  const claims = (e) => entries.filter((x) => x.code === e.code)
  const queue = (e) =>
    claims(e)
      .filter((x) => x.status === 'Waiting')
      .sort(order)
  const vacant = (e) => e.capacity - claims(e).filter((x) => x.status === 'Confirmed').length
  const lock = (t) => entries.find((x) => x.team === t.id && active(x))
  const notify = (recipients, r, action, at = f.clock) => {
    for (const to of recipients)
      notices.push({
        id: notices.length + 1,
        to,
        code: r.code,
        at,
        action,
        name: r.name,
        entry: r.members ? r.id : undefined,
        read: false,
      })
  }
  const confirm = (x) => {
    x.status = 'Confirmed'
    x.confirmed = f.clock
    change(x, 1)
    onConfirmation(f, x)
  }
  function settle() {
    for (const e of f.events
      .filter((e) => state(e, f.clock) === 'Open')
      .sort((a, b) => compare(a.code, b.code))) {
      let free = vacant(e)
      if (free)
        for (const x of queue(e)) {
          if (blockers(x).length || conflicts(f, x.code, x.members).length) continue
          confirm(x)
          notify(x.members, x, 'Promoted to confirmed')
          if (!--free) break
        }
    }
  }
  return {
    entries,
    teams,
    invites,
    notices,
    count,
    change,
    blockers,
    claims,
    queue,
    vacant,
    lock,
    notify,
    confirm,
    settle,
  }
}
export function settleClaims(f) { ledger(f).settle() }
export function advance(f, clock) {
  const { entries, invites, notify } = ledger(f)
  for (const e of f.events
    .filter((e) => e.published && f.clock < e.closing && e.closing <= clock)
    .sort((a, b) => compare(a.closing, b.closing) || compare(a.code, b.code))) {
    for (const i of invites)
      if (i.code === e.code && pending(i)) {
        i.status = 'Expired'
        i.resolved = e.closing
      }
    for (const x of entries)
      if (x.code === e.code && x.status === 'Waiting') {
        x.status = 'Expired'
        notify(x.members, x, 'Waiting list expired', e.closing)
      }
  }
  f.clock = clock
}
export function act(f, user, b, recipient) {
  const uid = String(user._id),
    org = user.role === 'Organizer'
  check(user.role === 'Participant' || (org && b.action === 'withdraw'), 'Access denied.', 403)
  const { entries, teams, invites, notices, change, blockers, vacant, lock, notify, confirm, settle } =
    ledger(f)
  if (b.action === 'read') {
    const n = notices.find((n) => n.id === b.id && n.to === uid)
    check(n, 'Notice unavailable.', 403)
    if (n.read) return false
    n.read = true
    return
  }
  const e = f.events.find((e) => e.code === b.code)
  check(e && state(e, f.clock) === 'Open', 'Registration is not open.')
  const code = e.code
  if (b.action === 'withdraw') {
    const x = entries.find((x) => x.code === code && x.id === b.id)
    check(
      x && (org ? e.owner === uid : x.captain === uid),
      'Only the entrant, recorded captain or owner may withdraw.',
      403,
    )
    if (x.status === 'Withdrawn') return false
    check(active(x), 'Entry is no longer active.')
    const reason = org ? text(b.reason, 'Withdrawal reason') : ''
    if (x.status === 'Confirmed') change(x, -1)
    x.status = 'Withdrawn'
    x.reason = reason
    onWithdrawal(f, x, org, user)
    notify(x.members, x, 'Withdrawn' + (reason ? ' · ' + reason : ''))
    settle()
    return
  }
  const member = (id) => teams.find((t) => t.code === code && t.members.includes(id))
  const expire = (match) => {
    for (const i of invites)
      if (i.code === code && pending(i) && match(i)) {
        i.status = 'Expired'
        i.resolved = f.clock
      }
  }
  const competition = e.format === 'Competition'
  if (b.action === 'enter') {
    const t = competition ? member(uid) : null
    if (competition) {
      check(t && t.id === b.team && t.captain === uid, 'Only this team’s captain can enter.', 403)
      check(t.members.length >= 3 && t.members.length <= 5, 'A competition requires 3 to 5 accepted members.')
    }
    const members = t ? [...t.members] : [uid]
    check(
      !entries.some((x) => x.code === code && active(x) && x.members.some((id) => members.includes(id))),
      'Already entered in this event.',
      409,
    )
    settle()
    const x = {
      id: entries.length + 1,
      code,
      members,
      captain: uid,
      division: user.division,
      team: t?.id ?? null,
      name: t?.name || '',
      submitted: f.clock,
      status: 'Waiting',
    }
    if (vacant(e)) {
      check(!blockers(x).length, 'A member has reached the four-entry limit.')
      check(!conflicts(f, x.code, x.members).length, 'A roster member has an overlapping confirmed session.')
      confirm(x)
    }
    entries.push(x)
    if (t) expire((i) => i.team === t.id)
    notify(members, x, x.status === 'Waiting' ? 'Added to waiting list' : 'Confirmed')
    return
  }
  check(competition, 'Teams are for competitions only.')
  if (b.action === 'create') {
    check(!member(uid), 'You already belong to a team in this competition.')
    teams.push({ id: teams.length + 1, code, name: text(b.name, 'Team name'), captain: uid, members: [uid] })
    expire((i) => i.to === uid)
    return
  }
  const t = teams.find((t) => t.code === code && t.id === b.team)
  check(t && !lock(t), 'Team unavailable or locked.')
  const captain = t.captain === uid
  if (b.action === 'leave') {
    check(
      !captain && t.members.includes(uid),
      'Only a member may leave. Captains must transfer leadership first.',
    )
    t.members = t.members.filter((id) => id !== uid)
    return
  }
  if (b.action === 'transfer') {
    check(captain && b.member !== uid && t.members.includes(b.member), 'Choose another accepted member.')
    t.captain = b.member
    return
  }
  if (b.action === 'invite') {
    check(captain, 'Only the captain may invite.', 403)
    check(recipient, 'Enter a registered participant email.')
    const to = String(recipient._id)
    check(!member(to), 'Already on a team for this competition.')
    check(t.members.length < 5, 'Team is full.')
    check(!invites.some((i) => pending(i) && i.team === t.id && i.to === to), 'Invitation already pending.')
    const i = {
      id: invites.length + 1,
      team: t.id,
      name: t.name,
      code,
      from: uid,
      to,
      at: f.clock,
      status: 'Pending',
    }
    invites.push(i)
    notify([to], i, 'Invited to join')
    return
  }
  const i = invites.find((i) => i.id === b.id && i.team === t.id && pending(i))
  check(i, 'Invitation no longer available.')
  if (b.action === 'revoke') {
    check(captain, 'Only the captain may revoke.', 403)
    i.status = 'Revoked'
    notify([i.to], i, 'Invitation revoked')
  } else {
    check(i.to === uid && ['accept', 'decline'].includes(b.action), 'Only the recipient may respond.', 403)
    if (b.action === 'accept') {
      check(!member(uid) && t.members.length < 5, 'Already on a team or team full.')
      t.members.push(uid)
      i.status = 'Accepted'
      expire((other) => other.to === uid)
    } else i.status = 'Declined'
    notify([t.captain], i, user.name + ' ' + i.status.toLowerCase() + ' the invitation')
  }
  i.resolved = f.clock
}
export function view(f, me, events) {
  if (!['Participant', 'Organizer'].includes(me?.role)) return {}
  const uid = String(me._id),
    org = me.role === 'Organizer'
  const { entries, teams, invites, notices, count, blockers, claims, queue, vacant, lock } = ledger(f)
  const ids = new Set()
  const include = (x) => {
    x.members.forEach((id) => ids.add(id))
    return x
  }
  for (const e of events) {
    if (org && !e.own) continue
    e.free = vacant(e)
    const waiting = queue(e)
    e.waiting = waiting.length
    if (org) {
      e.claims = [...waiting, ...claims(e).filter((x) => x.status !== 'Waiting')].map((x) => ({
        ...include(x),
        blocked: x.status === 'Waiting' ? blockers(x) : [],
        clashes: x.status === 'Waiting' ? conflicts(f, x.code, x.members) : [],
      }))
    } else
      e.mine =
        claims(e)
          .filter((x) => x.members.includes(uid))
          .at(-1)?.status || 'Not entered'
  }
  const data = {}
  if (!org) {
    data.used = count(uid)
    data.entries = entries
      .filter((x) => x.members.includes(uid))
      .map(include)
      .reverse()
    data.teams = teams
      .filter((t) => t.members.includes(uid))
      .map((t) => ({ ...include(t), status: lock(t)?.status || 'Not entered' }))
    data.invites = invites
      .filter(
        (i) => i.from === uid || i.to === uid || (pending(i) && data.teams.some((t) => t.id === i.team)),
      )
      .map((i) => {
        ids.add(i.from)
        ids.add(i.to)
        return i
      })
      .reverse()
    data.notices = notices.filter((n) => n.to === uid).reverse()
  }
  return { data, ids: [...ids] }
}
