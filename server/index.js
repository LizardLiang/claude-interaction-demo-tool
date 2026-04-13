import { createServer } from 'http'
import { parse } from 'url'
import { promises as fs } from 'fs'
import path from 'path'
import os from 'os'

const PORT = process.env.PORT || 3001
const DEFAULT_DIR = process.env.SESSION_DIR || path.resolve(process.cwd(), 'sessions')

function candidateDirs() {
  const home = os.homedir()
  const candidates = [
    // Windows common locations
    path.join(home, 'AppData', 'Roaming', 'Claude', 'Code', 'sessions'),
    path.join(home, 'AppData', 'Roaming', 'Anthropic', 'Claude', 'Code', 'sessions'),
    path.join(home, 'AppData', 'Local', 'Claude', 'Code', 'sessions'),
    path.join(home, 'Documents', 'Claude', 'sessions'),
    // Cross-platform fallbacks
    path.join(home, '.claude', 'projects'),
    path.join(home, '.claude', 'transcripts'),
    path.join(home, '.claude', 'sessions'),
    path.join(home, '.claude', 'code', 'sessions'),
    path.join(home, '.config', 'claude', 'code', 'sessions'),
    DEFAULT_DIR,
  ]
  return Array.from(new Set(candidates))
}

async function dirExists(d) {
  try { const st = await fs.stat(d); return st.isDirectory() } catch { return false }
}

async function readJsonFile(file) {
  const text = await fs.readFile(file, 'utf8')
  return JSON.parse(text)
}

async function listCandidateFiles(dir) {
  try {
    if (path.basename(dir).toLowerCase() === 'projects') {
      const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true })
      return entries
        .filter(entry => entry.isFile())
        .map(entry => path.join(entry.parentPath, entry.name))
        .filter(file => {
          const lower = file.toLowerCase()
          const base = path.basename(file).toLowerCase()
          if (!(lower.endsWith('.json') || lower.endsWith('.jsonl'))) return false
          if (lower.includes(`${path.sep}subagents${path.sep}`)) return false
          if (base.startsWith('agent-')) return false
          return true
        })
    }

    const all = await fs.readdir(dir)
    return all
      .filter(name => name.endsWith('.json') || name.endsWith('.jsonl'))
      .map(name => path.join(dir, name))
  } catch {
    return []
  }
}

function parseTimestamp(value, fallback = Date.now()) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    if (!Number.isNaN(parsed)) return parsed
  }
  return fallback
}

function safeJson(value) {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

function summarizeText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim()
}

function getRecordContent(record) {
  if (record?.message?.content != null) return record.message.content
  if (record?.content != null) return record.content
  return null
}

function normalizeContentParts(content) {
  if (content == null) return []
  return Array.isArray(content) ? content : [content]
}

function pushEvent(events, event) {
  if (!event || !event.text || !event.text.trim()) return
  events.push(event)
}

function extractTranscriptEvents(entries, createdAt) {
  const events = []
  const toolUseNames = new Map()

  for (const [index, record] of entries.entries()) {
    const timestamp = parseTimestamp(record?.timestamp, createdAt + index * 1000)
    const baseId = record?.uuid || `${index}`

    if (record?.type === 'assistant') {
      const parts = normalizeContentParts(getRecordContent(record))
      for (const [partIndex, part] of parts.entries()) {
        if (part?.type === 'text') {
          pushEvent(events, {
            id: `${baseId}:text:${partIndex}`,
            role: 'agent',
            text: summarizeText(part.text),
            timestamp,
            kind: 'message',
          })
          continue
        }

        if (part?.type === 'tool_use') {
          if (part.id) toolUseNames.set(part.id, part.name || 'tool_use')
          pushEvent(events, {
            id: `${baseId}:tool:${partIndex}`,
            role: 'tool',
            text: summarizeText(safeJson(part.input || {})),
            timestamp,
            toolName: part.name || 'tool_use',
            kind: 'tool_use',
            sourceRole: 'agent',
            targetRole: 'tool',
          })
        }
      }
      continue
    }

    if (record?.type === 'user') {
      const parts = normalizeContentParts(getRecordContent(record))
      for (const [partIndex, part] of parts.entries()) {
        if (typeof part === 'string') {
          const text = summarizeText(part)
          if (!text || text.startsWith('<local-command-caveat>') || text === '[Request interrupted by user]') continue
          pushEvent(events, {
            id: `${baseId}:user:${partIndex}`,
            role: 'user',
            text,
            timestamp,
            kind: 'message',
          })
          continue
        }

        if (part?.type === 'text') {
          const text = summarizeText(part.text)
          if (!text || text.startsWith('[BACKGROUND TASK COMPLETED]')) continue
          pushEvent(events, {
            id: `${baseId}:user:${partIndex}`,
            role: 'user',
            text,
            timestamp,
            kind: 'message',
          })
          continue
        }

        if (part?.type === 'tool_result') {
          const toolText = summarizeText(
            typeof part.content === 'string' ? part.content : safeJson(part.content)
          )
          const toolName = toolUseNames.get(part.tool_use_id) || 'tool_result'
          pushEvent(events, {
            id: `${baseId}:tool_result:${partIndex}`,
            role: 'tool',
            text: toolText,
            timestamp,
            toolName,
            kind: 'tool_result',
            sourceRole: 'tool',
            targetRole: toolName === 'Skill' ? 'user' : 'agent',
          })
        }
      }
      continue
    }

    if (record?.type === 'tool_result') {
      const toolName = record.tool_name || 'tool_result'
      pushEvent(events, {
        id: `${baseId}:tool_result`,
        role: 'tool',
        text: summarizeText(safeJson(record.tool_output || record.content || '')),
        timestamp,
        toolName,
        kind: 'tool_result',
        sourceRole: 'tool',
        targetRole: toolName === 'Skill' ? 'user' : 'agent',
      })
    }
  }

  return events
}

async function readTranscriptFile(file) {
  const text = await fs.readFile(file, 'utf8')
  const entries = []

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      entries.push(JSON.parse(trimmed))
    } catch {}
  }

  return entries
}

function buildTranscriptMeta(file, entries) {
  const first = entries[0] || {}
  const withSession = entries.find(entry => entry && (entry.sessionId || entry.cwd || entry.slug)) || first
  const firstTimestamp = parseTimestamp(first.timestamp, Date.now())
  const transcriptId = withSession.sessionId || path.parse(file).name
  const cwd = typeof withSession.cwd === 'string' ? withSession.cwd : ''
  const fallbackName = withSession.slug || path.basename(cwd) || path.parse(file).name
  const events = extractTranscriptEvents(entries, firstTimestamp)

  return {
    id: transcriptId,
    name: fallbackName,
    createdAt: firstTimestamp,
    eventCount: events.length,
    cwd,
    sourceType: 'transcript',
    events,
  }
}

async function readSessionSource(file) {
  const ext = path.extname(file).toLowerCase()

  if (ext === '.jsonl') {
    const entries = await readTranscriptFile(file)
    if (!entries.length) return null
    return buildTranscriptMeta(file, entries)
  }

  if (ext === '.json') {
    const session = await readJsonFile(file)
    if (!Array.isArray(session?.events)) return null
    return {
      id: session.id || path.parse(file).name,
      name: session.name || path.parse(file).name,
      createdAt: session.createdAt || Date.now(),
      eventCount: session.events.length,
      cwd: typeof session.cwd === 'string' ? session.cwd : '',
      sourceType: 'json',
      session,
    }
  }

  return null
}

async function listSessions(dir) {
  const files = await listCandidateFiles(dir)
  const sessions = []
  for (const p of files) {
    try {
      const source = await readSessionSource(p)
      if (!source || source.eventCount === 0) continue
      sessions.push({
        id: source.id,
        name: source.name,
        createdAt: source.createdAt,
        eventCount: source.eventCount,
        cwd: source.cwd || '',
        sourceDir: dir,
        sourcePath: p,
        sourceType: source.sourceType,
      })
    } catch {}
  }
  // Newest first
  sessions.sort((a,b)=>b.createdAt - a.createdAt)
  return sessions
}

async function listSessionsAuto() {
  const dirs = await Promise.all(candidateDirs().map(dirExists))
  const active = candidateDirs().filter((_, i) => dirs[i])
  const all = await Promise.all(active.map(d => listSessions(d)))
   // Flatten and de-duplicate by (sourceDir + id)
  const map = new Map()
  for (const arr of all) {
    for (const s of arr) {
      map.set(`${s.sourceDir}|${s.id}`, s)
    }
  }
  return Array.from(map.values()).sort((a,b)=>b.createdAt - a.createdAt)
}

async function getSession(dir, id) {
  const sessions = await listSessions(dir)
  const match = sessions.find(s => s.id === id)
  if (!match) throw new Error('Not found')

  const source = await readSessionSource(match.sourcePath)
  if (!source) throw new Error('Not found')

  if (source.sourceType === 'json') {
    return { session: source.session, sourceDir: dir, sourceType: source.sourceType }
  }

  return {
    session: {
      id: source.id,
      name: source.name,
      createdAt: source.createdAt,
      cwd: source.cwd || '',
      events: source.events,
    },
    sourceDir: dir,
    sourceType: source.sourceType,
  }
}

async function getSessionAuto(id) {
  const dirs = await Promise.all(candidateDirs().map(dirExists))
  const active = candidateDirs().filter((_, i) => dirs[i])
  for (const d of active) {
    try {
      const s = await getSession(d, id)
      return s
    } catch {}
  }
  throw new Error('Not found')
}

function sendJson(res, code, data) {
  const body = JSON.stringify(data)
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  })
  res.end(body)
}

function notFound(res) {
  res.writeHead(404)
  res.end('Not found')
}

createServer(async (req, res) => {
  const { pathname, query } = parse(req.url, true)
  const dir = (query.dir && typeof query.dir === 'string' && query.dir.trim()) ? query.dir : ''

  if (req.method === 'GET' && pathname === '/api/sessions') {
    const list = dir ? await listSessions(dir) : await listSessionsAuto()
    return sendJson(res, 200, list)
  }

  if (req.method === 'GET' && pathname && pathname.startsWith('/api/sessions/')) {
    const id = pathname.split('/').pop()
    try {
      const sdata = dir ? await getSession(dir, id) : await getSessionAuto(id)
      const session = sdata.session
      // Normalize shape
      const normalized = {
        id: session.id || id,
        name: session.name || id,
        createdAt: session.createdAt || Date.now(),
        eventCount: (session.events||[]).length,
        cwd: session.cwd || '',
        events: (session.events||[]).map((e, i) => ({
          id: e.id || `${i}`,
          role: e.role || 'tool',
          text: e.text || '',
          timestamp: e.timestamp || (session.createdAt || Date.now()) + i*1000,
          toolName: e.toolName,
          kind: e.kind,
          sourceRole: e.sourceRole,
          targetRole: e.targetRole,
        })),
        sourceDir: sdata.sourceDir,
        sourceType: sdata.sourceType
      }
      return sendJson(res, 200, normalized)
    } catch (e) {
      return notFound(res)
    }
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    })
    return res.end()
  }

  notFound(res)
}).listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`)
  console.log(`[server] session dir: ${DEFAULT_DIR}`)
})
