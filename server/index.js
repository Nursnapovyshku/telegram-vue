import { createApp } from './app.js'
const port = Number(process.env.PORT || 3001)
const server = await createApp()
server.listen(port, '127.0.0.1', () => console.log(`Telegram server: http://127.0.0.1:${port}`))
