import { act, advance, view, settleClaims } from '../participation.js'
import { ensureTask3, taskAction, taskView, validateAllocatedEvent } from '../task3.js'
import { ObjectId } from 'mongodb'
import express from 'express'
import { randomBytes, createHash } from 'node:crypto'
import { users, sessions, festivals, hash, matches } from '../db.js'
import { check, text, date, state, configure, changeEvent } from '../rules.js'

const app = express()
const api = express.Router()
const digest = (token) => createHash('sha256').update(token).digest('hex')
const cookie = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' }
const day = 86400000
app.disable('x-powered-by')
app.use('/api', api)
api.use(express.json(), async (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    check(
      req.is('application/json') && req.body && typeof req.body === 'object' && !Array.isArray(req.body),
      'Expected a JSON object.',
    )
  }
  const token = req.headers.cookie?.match(/(?:^|;\s*)sid=([a-f0-9]{64})/)?.[1]
  if (token) {
    req.sid = digest(token)
    const session = await sessions.findOne({ _id: req.sid, expires: { $gt: new Date() } })
    if (session) req.user = await users.findOne({ _id: session.user }, { projection: { password: 0 } })
  }
  next()
})

const role = (name) => (req, res, next) => {
  check(req.user, 'Please sign in.', 401)
  check(req.user.role === name, 'You do not have permission for this action.', 403)
  next()
}

async function signIn(req, res, id) {
  const token = randomBytes(32).toString('hex')
  if (req.sid) await sessions.deleteOne({ _id: req.sid })
  await sessions.insertOne({ _id: digest(token), user: id, expires: new Date(Date.now() + day) })
  res.cookie('sid', token, { ...cookie, maxAge: day }).sendStatus(204)
}

api.post('/login', async (req, res) => {
  const email = text(req.body.email, 'Email').toLowerCase()
  const user = await users.findOne({ email })
  check(
    user && typeof req.body.password === 'string' && (await matches(req.body.password, user.password)),
    'Incorrect email or password.',
    401,
  )
  await signIn(req, res, user._id)
})

api.post('/logout', async (req, res) => {
  if (req.sid) await sessions.deleteOne({ _id: req.sid })
  res.clearCookie('sid', cookie).sendStatus(204)
})

async function createUser(req, res) {
  const b = req.body
  // Use the matched route, regardless of casing or a trailing slash.
  const participant = req.route.path === '/register'
  if (participant)
    check(b.role === undefined || b.role === 'Participant', 'Registration is for participants only.')
  else check(['Organizer', 'Judge'].includes(b.role), 'Choose Organizer or Judge.')
  const email = text(b.email, 'Email').toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')
  const user = { name: text(b.name, 'Name'), email, role: participant ? 'Participant' : b.role }
  if (participant) {
    user.university = text(b.university, 'University')
    check(['A', 'B', 'C'].includes(b.division), 'Choose Academic Division A, B or C.')
    user.division = b.division
  }
  text(b.password, 'Password')
  user.password = await hash(b.password)
  const result = await users.insertOne(user)
  if (participant) await signIn(req, res, result.insertedId)
  else res.sendStatus(204)
}

api.post('/register', createUser)
api.post('/users', role('Admin'), createUser)
api.patch('/profile', role('Participant'), async (req, res) => {
  check(
    Object.keys(req.body).every((k) => ['name', 'university'].includes(k)),
    'Only name and university can change.',
  )
  const fields = { name: text(req.body.name, 'Name'), university: text(req.body.university, 'University') }
  await users.updateOne({ _id: req.user._id }, { $set: fields })
  res.sendStatus(204)
})

async function loadFestival() {
  const f = await festivals.findOne({ _id: 'P02' })
  check(f, 'Festival not initialized. Run npm run seed first.', 503)
  ensureTask3(f)
  return f
}

// A single festival document keeps the clock, events and date lock consistent.
// Retry with fresh data if another organizer or the admin saved concurrently.
async function update(change, res) {
  for (let i = 0; i < 30; i++) {
    const f = await loadFestival()
    if (change(f) === false) return res.sendStatus(204)
    const revision = f.revision++
    const result = await festivals.replaceOne({ _id: 'P02', revision }, f)
    if (result.matchedCount) return res.sendStatus(204)
  }
  check(false, 'The festival changed. Please try again.', 409)
}

api.put('/festival', role('Admin'), (req, res) => update((f) => configure(f, req.body), res))
api.post('/clock', role('Admin'), (req, res) =>
  update((f) => {
    const clock = date(req.body.clock, 'festival clock')
    check(f.clock && clock > f.clock, 'Choose a time later than the current festival clock.')
    advance(f, clock)
  }, res),
)

const eventAction = (action) => (req, res) =>
  update((f) => {
    changeEvent(f, String(req.user._id), req.params.code, action, req.body)
    validateAllocatedEvent(f, f.events.find(e=>e.code===(req.params.code || req.body.code)))
  }, res)
api.post('/events', role('Organizer'), eventAction('create'))
api.patch('/events/:code', role('Organizer'), eventAction('edit'))
for (const action of ['publish', 'unpublish']) {
  api.post('/events/:code/' + action, role('Organizer'), eventAction(action))
}

api.post('/participate', async (req, res) => {
  check(req.user, 'Sign in first.', 401)
  const recipient =
    req.body.action === 'invite'
      ? await users.findOne(
          { role: 'Participant', email: text(req.body.email, 'Email').toLowerCase() },
          { projection: { _id: 1 } },
        )
      : null
  return update((f) => act(f, req.user, req.body, recipient), res)
})

api.post('/task3', async (req,res) => {
  check(req.user, 'Sign in first.', 401)
  const judges = req.body.action === 'allocate' ? await users.find({role:'Judge'}, {projection:{name:1,email:1}}).toArray() : []
  return update(f => taskAction(f, req.user, req.body, judges, settleClaims), res)
})

api.get('/data', async (req, res) => {
  const me = req.user || null
  const admin = me?.role === 'Admin'
  const f = await loadFestival()
  const people = await users
    .find(admin ? {} : { role: 'Organizer' }, {
      projection: { name: 1, ...(admin && { email: 1, role: 1 }) },
    })
    .toArray()
  const names = new Map(people.map((u) => [String(u._id), u.name]))
  const events = f.events
    .filter((e) => e.published || admin || e.owner === String(me?._id))
    .map(({ owner, ...e }) => ({
      ...e,
      organizer: names.get(owner),
      own: owner === String(me?._id),
      state: state(e, f.clock),
    }))
  const participation = view(f, me, events)
  const data = participation.data || {}
  const judges = me?.role === 'Organizer' ? await users.find({role:'Judge'}, {projection:{name:1,email:1}}).toArray() : []
  const task = taskView(f, me, events, judges)
  const ids = [...new Set([...(participation.ids || []), ...task.ids])]
  if (participation.ids || task.ids.length) {
    const members = await users
      .find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1, email: 1 } })
      .toArray()
    data.people = Object.fromEntries(members.map((u) => [String(u._id), u.name + ' (' + u.email + ')']))
  }
  res.json({
    ...data,
    task3: task.data,
    me,
    users: admin ? people : undefined,
    events,
    title: f.title,
    first: f.first,
    clock: f.clock,
    locked: f.locked,
  })
})
api.use((req, res) => res.status(404).json({ error: 'Record or action not found.' }))
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'That email is already registered.' })
  if (err.expected) return res.status(err.status).json({ error: err.message })
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: 'Invalid or oversized request.' })
  console.error(err.name, err.code)
  res.status(500).json({ error: 'Unable to complete the request. Please try again.' })
})
export default app
