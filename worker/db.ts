import type { Env } from './env'

// A chat id is "wa:<phone>" for WhatsApp or "web:<random>" for the website.
const tables = [
  `CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY, name TEXT, phone TEXT,
    needs_staff TEXT,               -- why a person is needed, or null
    staff_until INTEGER DEFAULT 0,  -- the assistant stays quiet until this time
    flow TEXT,                      -- where the built-in booking questions have got to
    created_at INTEGER NOT NULL, last_in_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY, chat TEXT NOT NULL, role TEXT NOT NULL, text TEXT NOT NULL,
    ai INTEGER DEFAULT 0, at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS messages_chat ON messages (chat, at)',
  'CREATE INDEX IF NOT EXISTS messages_ai ON messages (ai, at)',
  `CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, chat TEXT, name TEXT NOT NULL, phone TEXT NOT NULL,
    treatment TEXT NOT NULL, dentist TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'requested', source TEXT NOT NULL,
    reminded INTEGER DEFAULT 0, followed INTEGER DEFAULT 0, rating INTEGER, comment TEXT, created_at INTEGER NOT NULL)`,
  // The database itself refuses to give one slot to two patients.
  `CREATE UNIQUE INDEX IF NOT EXISTS one_per_slot ON appointments (dentist, date, time) WHERE status IN ('requested', 'confirmed')`,
]

let ready: Promise<unknown> | null = null
/** Creates the tables the first time. Costs one small query per server start. */
export function prepare(env: Env) {
  ready ??= env.DB.batch(tables.map((t) => env.DB.prepare(t))).catch((e) => { ready = null; throw e })
  return ready
}

export type Role = 'patient' | 'assistant' | 'staff'
export type Chat = { id: string; name: string | null; phone: string | null; needs_staff: string | null; staff_until: number; flow: string | null; created_at: number; last_in_at: number }
export type Message = { id: string; chat: string; role: Role; text: string; at: number }

export const getChat = (env: Env, id: string) => env.DB.prepare('SELECT * FROM chats WHERE id = ?').bind(id).first<Chat>()

/** Saves a patient's message. Returns false if we already have it (Meta can send one twice). */
export async function saveIncoming(env: Env, m: { id: string; chat: string; text: string; name?: string; phone?: string }) {
  const now = Date.now()
  await env.DB.prepare(`INSERT INTO chats (id, name, phone, created_at, last_in_at) VALUES (?1, ?2, ?3, ?4, ?4)
    ON CONFLICT (id) DO UPDATE SET last_in_at = ?4, name = COALESCE(chats.name, ?2)`).bind(m.chat, m.name ?? null, m.phone ?? null, now).run()
  const { meta } = await env.DB.prepare(`INSERT OR IGNORE INTO messages (id, chat, role, text, at) VALUES (?, ?, 'patient', ?, ?)`).bind(m.id, m.chat, m.text, now).run()
  return meta.changes > 0
}

export const saveOutgoing = (env: Env, chat: string, role: 'assistant' | 'staff', text: string, ai = false) =>
  env.DB.prepare('INSERT INTO messages (id, chat, role, text, ai, at) VALUES (?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), chat, role, text, ai ? 1 : 0, Date.now()).run()

export async function history(env: Env, chat: string, limit = 30) {
  const { results } = await env.DB.prepare('SELECT * FROM messages WHERE chat = ? ORDER BY at DESC, rowid DESC LIMIT ?').bind(chat, limit).all<Message>()
  return results.reverse()
}

export const askForStaff = (env: Env, chat: string, reason: string) =>
  env.DB.prepare('UPDATE chats SET needs_staff = ? WHERE id = ?').bind(reason.slice(0, 300), chat).run()
