export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}

/** GET without a body, POST with one. Errors carry a sentence that can be shown as it is. */
export async function api<T>(url: string, body?: object): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  } catch { throw new ApiError('We could not reach the clinic. Please check your connection and try again.', 0) }
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) throw new ApiError(data?.error ?? 'Something went wrong. Please try again, or call us.', res.status)
  return data as T
}
