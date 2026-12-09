import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../server/app.js'

test('auth, ownership, messaging, persistence and logout', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'vue-chat-test-'))
  const dataFile = join(directory, 'db.json')
  let server
  async function start() {
    server = await createApp({ dataFile })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    return `http://127.0.0.1:${server.address().port}/api`
  }
  async function stop() { await new Promise((resolve) => server.close(resolve)) }
  let base = await start()
  const api = (path, token, body) => fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
  try {
    assert.equal((await api('/chats')).status, 401)
    assert.equal((await api('/login', null, { email: 'demo@example.com', password: 'wrong123' })).status, 401)
    const login = await (await api('/login', null, { email: 'demo@example.com', password: 'demo123' })).json()
    assert.ok(login.token)
    assert.equal(login.user.password, undefined)
    const chats = await (await api('/chats', login.token)).json()
    assert.equal(chats.length, 5)
    const bot = chats.find((chat) => chat.kind === 'bot')
    const path = `/chats/${bot.id}/messages`
    assert.equal((await api(path, login.token, { text: '   ' })).status, 400)
    const sent = await (await api(path, login.token, { text: 'Привет Vue' })).json()
    assert.equal(sent.messages.length, 2)
    assert.equal(sent.messages[0].outgoing, true)
    assert.equal(sent.messages[1].outgoing, false)
    const second = await (await api('/register', null, { name: 'Student', email: 'student@example.com', password: 'test123' })).json()
    assert.equal((await api(path, second.token)).status, 404)
    assert.equal((await api('/register', null, { name: 'Student', email: 'student@example.com', password: 'test123' })).status, 409)
    await stop()
    base = await start()
    const persisted = await (await api(path, login.token)).json()
    assert.ok(persisted.some((message) => message.text === 'Привет Vue'))
    const updated = await (await api('/chats', login.token)).json()
    assert.equal(updated.find((chat) => chat.id === bot.id).unread, 0)
    assert.equal((await api('/logout', login.token, {})).status, 200)
    assert.equal((await api('/me', login.token)).status, 401)
  } finally {
    await stop()
    await rm(directory, { recursive: true, force: true })
  }
})
