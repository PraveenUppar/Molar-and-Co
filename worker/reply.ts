import { today } from '../src/lib/dates'
import { aiReply } from './assistant'
import { getChat, history, saveOutgoing } from './db'
import type { Env } from './env'
import { scriptedReply } from './scripted'

async function aiAvailable(env: Env) {
  if (!env.ANTHROPIC_API_KEY) return false
  const midnight = Date.parse(today() + 'T00:00:00+05:30')
  const row = await env.DB.prepare('SELECT COUNT(*) n FROM messages WHERE ai = 1 AND at >= ?').bind(midnight).first<{ n: number }>()
  return (row?.n ?? 0) < Number(env.AI_DAILY_LIMIT || 300)
}

/**
 * Writes and saves the next reply in a chat. Returns null when nothing should be sent:
 * staff are handling the chat, or the patient has sent another message since (that one gets the reply).
 */
export async function nextReply(env: Env, chatId: string, messageId: string): Promise<string | null> {
  const [chat, messages] = await Promise.all([getChat(env, chatId), history(env, chatId)])
  const latest = messages.findLast((m) => m.role === 'patient')
  if (!chat || !latest || latest.id !== messageId || chat.staff_until > Date.now()) return null

  let text: string
  let ai = await aiAvailable(env)
  try {
    text = ai ? await aiReply(env, chat, messages) : await scriptedReply(env, chat, latest.text)
  } catch (e) {
    if (!ai) throw e
    ai = false
    text = await scriptedReply(env, chat, latest.text)
  }
  await saveOutgoing(env, chatId, 'assistant', text, ai)
  return text
}
