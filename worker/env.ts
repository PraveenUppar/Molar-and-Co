export type Env = {
  DB: D1Database
  ASSETS: Fetcher
  LIMIT: RateLimit
  CLAUDE_MODEL: string
  AI_DAILY_LIMIT: string
  WHATSAPP_API_VERSION: string
  WHATSAPP_PHONE_ID?: string
  // Secrets
  ANTHROPIC_API_KEY?: string
  /** Only for tests: send Claude requests somewhere else */
  ANTHROPIC_BASE_URL?: string
  WHATSAPP_BASE_URL?: string
  STAFF_PASSWORD?: string
  WHATSAPP_TOKEN?: string
  WHATSAPP_APP_SECRET?: string
  WHATSAPP_VERIFY_TOKEN?: string
}
