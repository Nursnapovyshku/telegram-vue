import http from 'node:http'
import { randomUUID, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const now = () => new Date().toISOString()
const publicUser = ({ id, name, email }) => ({ id, name, email })
function passwordHash(password, salt) { return scryptSync(password, salt, 64).toString('hex') }
function makeUser(name, email, password) {
  const salt = randomBytes(16).toString('hex')
  return { id: randomUUID(), name, email, salt, password: passwordHash(password, salt) }
}
function seedChats(userId) {
  return [
    { id: randomUUID(), userId, name: 'Vue Assistant', color: '#4ba6df', status: 'Демо-бот · отвечает автоматически', kind: 'bot', unread: 1, lastMessage: 'Привет! Напиши мне, и я отвечу 👋', updatedAt: now() },
    { id: randomUUID(), userId, name: 'Алия', color: '#c48bd0', status: 'была недавно', kind: 'person', unread: 2, lastMessage: 'Как продвигается проект?', updatedAt: now() },
    { id: randomUUID(), userId, name: 'KBTU · Vue', color: '#70b699', status: 'Учебная группа', kind: 'group', unread: 0, lastMessage: 'Не забудьте загрузить проект в Git!', updatedAt: now() },
    { id: randomUUID(), userId, name: 'Данияр', color: '#e8ae68', status: 'был недавно', kind: 'person', unread: 0, lastMessage: 'Удачи на сдаче! 🚀', updatedAt: now() },
    { id: randomUUID(), userId, name: 'Избранное', color: '#729be0', status: 'Личные заметки', kind: 'saved', unread: 0, lastMessage: 'Здесь можно сохранять свои заметки', updatedAt: now() },
  ]
}
function addUserData(db, user) {
  db.users.push(user)
  const chats = seedChats(user.id)
  db.chats.push(...chats)
  db.messages.push(...chats.map((chat) => ({ id: randomUUID(), chatId: chat.id, text: chat.lastMessage, outgoing: false, createdAt: now() })))
}
class ApiError extends Error { constructor(status, message) { super(message); this.status = status } }
async function readBody(req) {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (Buffer.byteLength(body) > 20000) throw new ApiError(413, 'Слишком большой запрос')
  }
  try { return JSON.parse(body || '{}') } catch { throw new ApiError(400, 'Некорректный JSON') }
}

export async function createApp({ dataFile = resolve(root, 'server/data/db.json') } = {}) {
  let db
  try { db = JSON.parse(await readFile(dataFile, 'utf8')) }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    db = { users: [], sessions: [], chats: [], messages: [] }
    addUserData(db, makeUser('Демо студент', 'demo@example.com', 'demo123'))
  }
  await mkdir(dirname(dataFile), { recursive: true })
  // Serialize writes so simultaneous requests cannot corrupt the JSON file.
  let pendingWrite = Promise.resolve()
  function save() {
    const snapshot = JSON.stringify(db, null, 2)
    pendingWrite = pendingWrite.catch(() => {}).then(() => writeFile(dataFile, snapshot))
    return pendingWrite
  }
  await save()
  function send(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
  }
  const server = http.createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      if (!path.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') throw new ApiError(405, 'Метод не поддерживается')
        const dist = resolve(root, 'dist')
        let filename = resolve(dist, `.${decodeURIComponent(path === '/' ? '/index.html' : path)}`)
        if (!filename.startsWith(dist + sep)) throw new ApiError(403, 'Нет доступа')
        let content
        try { content = await readFile(filename) }
        catch { throw new ApiError(404, 'Сначала выполните npm run build или запустите npm run dev') }
        const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }
        res.writeHead(200, { 'Content-Type': types[extname(filename)] || 'application/octet-stream' })
        return res.end(req.method === 'HEAD' ? undefined : content)
      }
      if (req.method === 'POST' && ['/api/login', '/api/register'].includes(path)) {
        const body = await readBody(req)
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
        const password = typeof body.password === 'string' ? body.password : ''
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 6 || password.length > 128) throw new ApiError(400, 'Укажите почту и пароль от 6 до 128 символов')
        let user = db.users.find((item) => item.email === email)
        if (path === '/api/register') {
          if (user) throw new ApiError(409, 'Эта почта уже зарегистрирована')
          const name = typeof body.name === 'string' ? body.name.trim() : ''
          if (!name || name.length > 60) throw new ApiError(400, 'Укажите имя до 60 символов')
          user = makeUser(name, email, password)
          addUserData(db, user)
        } else if (!user || !timingSafeEqual(Buffer.from(user.password, 'hex'), Buffer.from(passwordHash(password, user.salt), 'hex'))) {
          throw new ApiError(401, 'Неверная почта или пароль')
        }
        const token = randomBytes(32).toString('hex')
        db.sessions = db.sessions.filter((item) => item.expiresAt > Date.now())
        db.sessions.push({ token, userId: user.id, expiresAt: Date.now() + 7 * 86400000 })
        await save()
        return send(res, 200, { token, user: publicUser(user) })
      }
      const token = req.headers.authorization?.replace(/^Bearer /, '')
      const session = db.sessions.find((item) => item.token === token && item.expiresAt > Date.now())
      if (!session) throw new ApiError(401, 'Войдите в аккаунт')
      const user = db.users.find((item) => item.id === session.userId)
      if (path === '/api/me' && req.method === 'GET') return send(res, 200, publicUser(user))
      if (path === '/api/logout' && req.method === 'POST') {
        db.sessions = db.sessions.filter((item) => item.token !== token)
        await save()
        return send(res, 200, { ok: true })
      }
      if (path === '/api/chats' && req.method === 'GET') return send(res, 200, db.chats.filter((chat) => chat.userId === user.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
      const match = path.match(/^\/api\/chats\/([^/]+)\/messages$/)
      if (match) {
        const chat = db.chats.find((item) => item.id === match[1] && item.userId === user.id)
        if (!chat) throw new ApiError(404, 'Чат не найден')
        if (req.method === 'GET') {
          chat.unread = 0
          await save()
          return send(res, 200, db.messages.filter((item) => item.chatId === chat.id))
        }
        if (req.method === 'POST') {
          const body = await readBody(req)
          const text = typeof body.text === 'string' ? body.text.trim() : ''
          if (!text || text.length > 2000) throw new ApiError(400, 'Сообщение должно содержать от 1 до 2000 символов')
          const messages = [{ id: randomUUID(), chatId: chat.id, text, outgoing: true, createdAt: now() }]
          if (chat.kind === 'bot') {
            const reply = /привет|hello|салам/i.test(text) ? 'Привет! 👋 Я демо-бот. Могу поддержать разговор и проверить отправку сообщений.' : /vue|проект/i.test(text) ? 'В проекте есть Vue 3, Router, Pinia и Ant Design Vue. Продолжай, всё получится! 🚀' : 'Сообщение получил! ✅ История сохраняется на сервере, можешь обновить страницу.'
            messages.push({ id: randomUUID(), chatId: chat.id, text: reply, outgoing: false, createdAt: now() })
          }
          db.messages.push(...messages)
          chat.lastMessage = messages.at(-1).text
          chat.updatedAt = messages.at(-1).createdAt
          await save()
          return send(res, 201, { messages })
        }
      }
      throw new ApiError(404, 'Маршрут не найден')
    } catch (error) {
      if (!error.status) console.error(error)
      send(res, error.status || 500, { message: error.status ? error.message : 'Ошибка сервера' })
    }
  })
  return server
}
