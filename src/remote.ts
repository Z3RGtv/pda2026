import type { Board, Command } from './model'
export const googleId = '128990685472-2ef08a8s9n0ah76sd3nikru5am2vf3n7.apps.googleusercontent.com'
const api = 'https://stavqzsjxztwmoqdgfqw.supabase.co/functions/v1/festa'
const key = 'meia-noite:2026'
export const session = () => sessionStorage.getItem(key)
export const clear = () => sessionStorage.removeItem(key)
const messages: Record<string, string> = {
  login: 'A Google não conseguiu confirmar a tua conta. Volta a entrar.',
  expired: 'A sessão terminou. Entra novamente com o Google.',
  duplicate: 'Este artigo já existe. Procura-o na lista geral.',
  owner: 'Só quem adicionou o artigo pode alterá-lo.',
  changed: 'Este artigo mudou entretanto. Confirma a lista.',
  missing: 'O artigo já foi removido.',
  limit: 'Atingiste o limite de artigos por pessoa.',
  invalid: 'Confirma o nome, a quantidade e a categoria.',
}
export class RemoteError extends Error {
  code: string
  constructor(code: string) {
    super(messages[code] ?? 'Não foi possível contactar o grupo. Tenta novamente.')
    this.code = code
  }
}
async function request<T>(body: object, token?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = 'Bearer ' + token
  let response
  try {
    response = await fetch(api, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new RemoteError('offline')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data || data.error) throw new RemoteError(data?.error ?? 'server')
  return data
}
export async function login(credential: string) {
  const { token } = await request<{ token: string }>({ op: 'login', credential })
  sessionStorage.setItem(key, token)
  return token
}
export const send = (token: string, cmd: Command | { op: 'read' | 'logout' }) =>
  request<Board>(cmd, token)
