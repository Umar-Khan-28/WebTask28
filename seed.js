import { randomBytes } from 'node:crypto'
import { client, users, festivals, hash } from './db.js'
import { changeEvent } from './rules.js'

async function seed() {
  if (await festivals.findOne({ _id: 'P02' })) {
    console.log('Already configured. No data changed.')
    return
  }
  const blank = process.argv.includes('--blank')
  const f = { _id: 'P02', revision: 0, locked: false, events: [] }
  const accounts = [
    ['Admin', 'Festival Admin', 'admin', 'ADMIN_PASSWORD'],
    ['Organizer', 'Ayesha Khan', 'organizer1', 'ORG1_PASSWORD'],
    ['Organizer', 'Hamza Ali', 'organizer2', 'ORG2_PASSWORD'],
  ]
  const ids = []
  for (const [role, name, login, env] of accounts.slice(0, blank ? 1 : 3)) {
    const email = login + '@techfest.example'
    const existing = await users.findOne({ email })
    if (existing && existing.role !== role) throw Error('Email already assigned. Use an empty database.')
    if (existing) {
      ids.push(String(existing._id))
      continue
    }
    const password = process.env[env] || randomBytes(16).toString('base64url')
    const result = await users.insertOne({ role, name, email, password: await hash(password) })
    ids.push(String(result.insertedId))
    console.log(email, process.env[env] ? 'uses ' + env : password)
  }
  if (!blank) {
    Object.assign(f, {
      title: 'University Technology Festival',
      first: '2027-01-22',
      clock: '2027-01-01T09:00',
    })
    const program = [
      [
        1,
        'CODE01',
        'Code Sprint',
        'Competition',
        20,
        1500,
        '08T09:00',
        '13T17:00',
        'Race the clock to solve a sequence of algorithm challenges with your team.',
      ],
      [
        2,
        'AI02',
        'AI Foundations',
        'Workshop',
        22,
        0,
        '09T10:00',
        '14T12:00',
        'Train a small classifier and explore how data choices affect its predictions.',
      ],
      [
        1,
        'BOT03',
        'Robotics Challenge',
        'Competition',
        16,
        2500,
        '10T11:00',
        '15T16:00',
        'Build and program a robot to navigate a timed obstacle course.',
      ],
      [
        2,
        'UI04',
        'Interface Design',
        'Workshop',
        18,
        500,
        '02T09:00',
        '11T13:00',
        'Turn a mobile app sketch into an interactive prototype and test it with a partner.',
      ],
      [
        2,
        'WEB05',
        'Web Development',
        'Workshop',
        22,
        800,
        '13T09:00',
        '17T16:00',
        'Build a responsive website with accessible navigation and forms.',
      ],
      [
        1,
        'DATA06',
        'Data Visualization',
        'Workshop',
        20,
        0,
        '14T10:00',
        '17T16:00',
        'Transform a raw dataset into a clear visual story with interactive charts.',
      ],
      [
        2,
        'GAME07',
        'Game Jam',
        'Competition',
        12,
        4000,
        '03T10:00',
        '08T12:00',
        'Design a playable game around a surprise theme in a team sprint.',
      ],
      [
        1,
        'APP08',
        'App Innovation',
        'Competition',
        15,
        1000,
        '15T16:00',
        '20T18:00',
        'Prototype a mobile app that solves a problem on campus and pitch it to the panel.',
      ],
    ]
    for (const [i, code, title, format, capacity, fee, start, end, description] of program) {
      changeEvent(f, ids[i], null, 'create', {
        code,
        title,
        format,
        capacity,
        fee,
        description,
        opening: '2027-01-' + start,
        closing: '2027-01-' + end,
      })
      changeEvent(f, ids[i], code, 'publish')
    }
    f.clock = '2027-01-12T10:00'
  }
  await festivals.insertOne(f)
}
try {
  await seed()
} finally {
  await client.close()
}
