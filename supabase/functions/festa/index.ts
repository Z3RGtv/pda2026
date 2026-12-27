import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6.3.1'
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const clientId = '128990685472-2ef08a8s9n0ah76sd3nikru5am2vf3n7.apps.googleusercontent.com'
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const secret = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default
  ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret, {
  auth: { persistSession: false, autoRefreshToken: false }
})
const headers = {
  'access-control-allow-origin': 'https://z3rgtv.github.io',
  'access-control-allow-headers': 'content-type, authorization',
  'access-control-allow-methods': 'POST, OPTIONS',
  'cache-control': 'no-store',
}
function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers })
}
function hex(bytes: Uint8Array) {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}
async function hash(token: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))))
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, {headers})
  if (req.method !== 'POST') return reply({error:'method'},405)
  try {
    const body = await req.text()
    if (body.length > 8192) return reply({error:'invalid'},413)
    const cmd = JSON.parse(body)
    if (!cmd || typeof cmd.op !== 'string') return reply({error:'invalid'},400)
    if (cmd.op === 'login') {
      // Only a Google-signed ID token for this web client can create an app session.
      const verified = await jwtVerify(String(cmd.credential), keys, {
        issuer:['https://accounts.google.com','accounts.google.com'], audience:clientId,
        algorithms:['RS256'], requiredClaims:['sub','iat','exp'], maxTokenAge:'10 minutes'
      }).catch(() => null)
      const person = verified?.payload
      if (!person?.sub || person.email_verified !== true || (person.azp && person.azp !== clientId)) {
        return reply({error:'login'},401)
      }
      const first = String(person.given_name || person.name || 'Participante').trim().split(/\s/)[0]
      const last = String(person.family_name || '').trim().slice(0,1)
      const token = hex(crypto.getRandomValues(new Uint8Array(32)))
      const {error} = await db.rpc('party_login', {
        subject: person.sub, display_name: (first + (last ? ' '+last+'.' : '')).slice(0,36) || 'Participante',
        token_hash: await hash(token)
      })
      if (error) return reply({error:'server'},503)
      return reply({token})
    }
    const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization') ?? '')?.[1]
    if (!token) return reply({error:'expired'},401)
    const {data,error} = await db.rpc('party_board', {token_hash:await hash(token),cmd})
    if (error) return reply({error:'server'},503)
    return reply(data,data.error === 'expired' ? 401 : data.error ? 409 : 200)
  } catch (e) {
    return e instanceof SyntaxError ? reply({error:'invalid'},400) : reply({error:'server'},503)
  }
})
