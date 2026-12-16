export type Channel = { name: string; url: string; group: string; logo?: string }

export function parseM3U(input: string): Channel[] {
  const lines = input.replace(/^\uFEFF/, '').split(/\r?\n/).map(x => x.trim())
  const channels: Channel[] = []
  let current: Partial<Channel> | null = null

  for (const line of lines) {
    if (!line) continue
    if (line.startsWith('#EXTINF')) {
      const comma = line.lastIndexOf(',')
      const name = comma >= 0 ? line.slice(comma + 1).trim() : 'İsimsiz kanal'
      const attr = (key: string) => line.match(new RegExp(`${key}="([^"]*)"`))?.[1]
      current = {
        name: name || 'İsimsiz kanal',
        group: attr('group-title') || 'Diğer',
        logo: attr('tvg-logo') || undefined
      }
    } else if (!line.startsWith('#') && current) {
      channels.push({ name: current.name || 'İsimsiz kanal', group: current.group || 'Diğer', logo: current.logo, url: line })
      current = null
    }
  }
  return channels
}
