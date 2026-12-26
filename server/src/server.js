import { createServer } from 'node:http'
import app from './app.js'
import { initializeCloudinary } from './config/cloudinary.js'
import { connectDB, disconnectDB } from './config/db.js'
import { env } from './config/env.js'
import { initializeFirebaseAdmin } from './config/firebaseAdmin.js'
import { createSocketServer } from './socket/socketServer.js'

let server
let io

async function startServer() {
  await connectDB()
  initializeFirebaseAdmin()
  initializeCloudinary()

  server = createServer(app)
  io = createSocketServer(server)
  app.set('io', io)

  server.listen(env.port, () => {
    console.log(
      `[server] RoomDekho API & Socket.IO listening on http://localhost:${env.port} (${env.nodeEnv})`,
    )
  })
}

async function shutdown(signal) {
  console.log(`\n[server] Received ${signal}. Shutting down gracefully...`)
  if (io) {
    io.close()
  }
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
