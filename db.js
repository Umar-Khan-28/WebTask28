import { MongoClient } from 'mongodb'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
export const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/festival_p02')
const db = client.db()
export const users = db.collection('users')
export const sessions = db.collection('sessions')
export const festivals = db.collection('festivals')
await users.createIndex({ email: 1 }, { unique: true })
await sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 })

export async function hash(password) {
  const salt = randomBytes(16).toString('hex')
  const key = await derive(password, salt, 64)
  return salt + ':' + key.toString('hex')
}

export async function matches(password, stored) {
  const [salt, key] = stored.split(':')
  return timingSafeEqual(await derive(password, salt, 64), Buffer.from(key, 'hex'))
}
