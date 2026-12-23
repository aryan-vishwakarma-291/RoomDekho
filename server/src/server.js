import app from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { env } from './config/env.js'
import { initializeFirebaseAdmin } from './config/firebaseAdmin.js'

let server

async function startServer() {
  await connectDB()
  initializeFirebaseAdmin()

  server = app.listen(env.port, () => {
    console.log(
      `[server] RoomDekho API listening on http://localhost:${env.port} (${env.nodeEnv})`,
    )
  })
}

async function shutdown(signal) {
  console.log(`\n[server] Received ${signal}. Shutting down gracefully...`)
  if (server) {
    server.close(async () => {
      await disconnectDB()
      process.exit(0)
    })
  } else {
    await disconnectDB()
    process.exit(0)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

startServer().catch((error) => {
  console.error('[server] Startup failed:', error.message)
  process.exit(1)
})
