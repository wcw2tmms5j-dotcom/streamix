import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const url = Deno.env.get('SUPABASE_URL')!
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } })
  const adminClient = createClient(url, service)

  const { data: { user }, error: authError } = await caller.auth.getUser()
  if (authError || !user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await adminClient.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const username = String(body.username || '').trim().toLowerCase()
  const password = String(body.password || '')
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return Response.json({ error: 'Invalid username' }, { status: 400 })
  if (password.length < 10) return Response.json({ error: 'Password must be at least 10 characters' }, { status: 400 })

  const email = `${username}@streamix.local`
  const { data, error } = await adminClient.auth.admin.createUser({ email, password, email_confirm: true })
  if (error || !data.user) return Response.json({ error: error?.message || 'Create failed' }, { status: 400 })

  const { error: profileError } = await adminClient.from('profiles').insert({ id: data.user.id, username, role: 'user' })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(data.user.id)
    return Response.json({ error: 'Profile creation failed' }, { status: 500 })
  }
  return Response.json({ ok: true, username })
})
