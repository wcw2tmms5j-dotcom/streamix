import { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { parseM3U, type Channel } from './lib/m3u'
import { Tv, Search, Plus, LogOut, Upload, Shield, Play, Star, Link as LinkIcon, Menu, X } from 'lucide-react'

type Profile = { id: string; username: string; role: 'admin' | 'user' }

function VideoPlayer({ channel }: { channel: Channel | null }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = videoRef.current
    if (!video || !channel?.url) return
    let hls: Hls | null = null
    if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = channel.url
    else if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true })
      hls.loadSource(channel.url)
      hls.attachMedia(video)
    } else video.src = channel.url
    return () => { hls?.destroy(); video.pause(); video.removeAttribute('src'); video.load() }
  }, [channel])
  return <div className="video-wrap">{channel ? <video ref={videoRef} controls autoPlay playsInline /> : <div className="player-empty"><Tv size={48}/><span>İzlemek için bir kanal seç</span></div>}</div>
}

export default function App() {
  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loginUser, setLoginUser] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [error, setError] = useState('')
  const [channels, setChannels] = useState<Channel[]>([])
  const [active, setActive] = useState<Channel | null>(null)
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('Tümü')
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [favorites, setFavorites] = useState<string[]>([])
  const [showFavorites, setShowFavorites] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    async function loadProfile() {
      if (!session?.user || !supabase) { setProfile(null); return }
      const { data } = await supabase.from('profiles').select('id, username, role').eq('id', session.user.id).single()
      if (data) setProfile(data as Profile)
    }
    loadProfile()
  }, [session])

  async function login(e: React.FormEvent) {
    e.preventDefault(); setError('')
    if (!supabase) { setError('Önce Supabase bağlantısını .env dosyasına eklemelisin.'); return }
    const email = loginUser.includes('@') ? loginUser : `${loginUser}@streamix.local`
    const { error } = await supabase.auth.signInWithPassword({ email, password: loginPass })
    if (error) setError('Giriş başarısız. Kullanıcı adı veya şifre hatalı.')
  }

  async function logout() {
    await supabase?.auth.signOut()
    setChannels([]); setActive(null); setProfile(null)
  }

  async function loadUrl() {
    setNotice('')
    try {
      const response = await fetch(playlistUrl)
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const parsed = parseM3U(await response.text())
      if (!parsed.length) throw new Error('M3U içinde kanal bulunamadı.')
      setChannels(parsed); setActive(parsed[0]); setShowAdd(false); setNotice(`${parsed.length} kanal yüklendi.`)
    } catch { setNotice('Liste yüklenemedi. URL erişilebilir olmalı ve CORS izni vermeli. M3U dosyasını da deneyebilirsin.') }
  }

  async function loadFile(file?: File) {
    if (!file) return
    const parsed = parseM3U(await file.text())
    setChannels(parsed); setActive(parsed[0] || null); setShowAdd(false)
    setNotice(`${parsed.length} kanal dosyadan yüklendi.`)
  }

  async function createUser(e: React.FormEvent) {
    e.preventDefault(); setNotice('')
    const { data: { session: s } } = await supabase!.auth.getSession()
    const { data, error } = await supabase!.functions.invoke('admin-create-user', {
      body: { username: newUsername, password: newPassword },
      headers: { Authorization: `Bearer ${s?.access_token}` }
    })
    if (error || data?.error) setNotice('Kullanıcı oluşturulamadı. Edge Function ve yönetici yetkisini kontrol et.')
    else { setNotice('Kullanıcı oluşturuldu.'); setNewUsername(''); setNewPassword('') }
  }

  const groups = useMemo(() => ['Tümü', ...Array.from(new Set(channels.map(c => c.group)))], [channels])
  const visible = channels.filter(c => (!showFavorites || favorites.includes(c.url)) && (group === 'Tümü' || c.group === group) && c.name.toLowerCase().includes(search.toLowerCase()))

  if (!session) return <main className="login-screen"><div className="login-card"><div className="brand"><span className="brand-mark">S</span> STREAMIX</div><p className="muted">Kendi yayın dünyana hoş geldin.</p><form onSubmit={login}><label>Kullanıcı adı veya e-posta</label><input value={loginUser} onChange={e => setLoginUser(e.target.value)} autoComplete="username" required/><label>Şifre</label><input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} autoComplete="current-password" required/><button className="primary full">Giriş yap</button></form>{error && <p className="error">{error}</p>}{!isSupabaseConfigured && <p className="hint">Kurulum gerekiyor: .env.example dosyasını .env olarak kopyalayıp Supabase bilgilerini gir.</p>}</div></main>

  return <div className="app-shell"><header className="topbar"><div className="brand"><span className="brand-mark">S</span> STREAMIX</div><nav><button onClick={() => {setShowFavorites(false);setGroup('Tümü')}}>Ana sayfa</button><button onClick={() => setShowFavorites(true)}><Star size={15}/> Favoriler</button></nav><div className="top-actions"><span className="user-label">{profile?.username || session.user.email}</span>{profile?.role === 'admin' && <button className="icon-btn" title="Yönetim" onClick={() => setShowAdmin(!showAdmin)}><Shield/></button>}<button className="icon-btn" title="Çıkış" onClick={logout}><LogOut/></button></div></header>
    <section className="hero"><div className="hero-content"><span className="eyebrow">KİŞİSEL YAYIN MERKEZİN</span><h1>İzlemek istediğin<br/><em>her şey burada.</em></h1><p>M3U listeni ekle, kanallarını keşfet ve favorilerini oluştur.</p><div className="hero-buttons"><button className="primary" onClick={() => setShowAdd(true)}><Plus size={18}/> Liste ekle</button>{active && <button className="secondary" onClick={() => document.getElementById('player')?.scrollIntoView({behavior:'smooth'})}><Play size={17}/> İzlemeye devam et</button>}</div></div></section>
    {notice && <div className="notice">{notice}</div>}
    {showAdd && <section className="panel"><div className="panel-head"><h2>Oynatma listesi ekle</h2><button className="icon-btn" onClick={() => setShowAdd(false)}><X/></button></div><div className="add-row"><LinkIcon/><input placeholder="https://ornek.com/liste.m3u" value={playlistUrl} onChange={e => setPlaylistUrl(e.target.value)}/><button className="primary" onClick={loadUrl}>URL yükle</button></div><label className="upload-button"><Upload size={17}/> M3U dosyası seç<input type="file" accept=".m3u,.m3u8,.txt" onChange={e => loadFile(e.target.files?.[0])}/></label></section>}
    {showAdmin && profile?.role === 'admin' && <section className="panel"><h2><Shield size={20}/> Yönetici paneli</h2><p className="muted">Yeni kullanıcı hesapları yalnızca yönetici tarafından oluşturulur.</p><form className="admin-form" onSubmit={createUser}><input placeholder="Yeni kullanıcı adı" value={newUsername} onChange={e => setNewUsername(e.target.value)} required/><input type="password" minLength={10} placeholder="Geçici şifre (en az 10 karakter)" value={newPassword} onChange={e => setNewPassword(e.target.value)} required/><button className="primary">Kullanıcı oluştur</button></form></section>}
    <section id="player" className="player-section"><div className="section-title"><h2>{active?.name || 'Canlı TV'}</h2><span className="live-dot">CANLI</span></div><VideoPlayer channel={active}/></section>
    <section className="channels-section"><div className="section-title"><h2>{showFavorites ? 'Favorilerin' : 'Kanallar'}</h2><span className="muted">{visible.length} kanal</span></div><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Kanal ara..." value={search} onChange={e => setSearch(e.target.value)}/></div><select value={group} onChange={e => setGroup(e.target.value)}>{groups.map(g => <option key={g}>{g}</option>)}</select></div><div className="channel-grid">{visible.map((c, i) => <article className={`channel-card ${active?.url === c.url ? 'selected' : ''}`} key={c.url+i}><button className="channel-main" onClick={() => {setActive(c);setShowFavorites(false)}}>{c.logo ? <img src={c.logo} onError={e => (e.currentTarget.style.display='none')} /> : <Tv/>}<span>{c.name}</span><small>{c.group}</small></button><button className={`fav ${favorites.includes(c.url) ? 'on' : ''}`} onClick={() => setFavorites(v => v.includes(c.url) ? v.filter(x => x !== c.url) : [...v,c.url])}><Star size={16} fill={favorites.includes(c.url) ? 'currentColor' : 'none'}/></button></article>)}</div>{!channels.length && <div className="empty-state"><Tv size={36}/><p>Henüz kanal yüklenmedi.</p><button className="primary" onClick={() => setShowAdd(true)}>İlk M3U listeni ekle</button></div>}</section>
    <footer>STREAMIX <span>•</span> Kişisel IPTV oynatıcın. Yalnızca izleme hakkına sahip olduğun yayınları kullan.</footer>
  </div>
}
