import { getDatabaseStatus } from '../config/db.js'
import { env } from '../config/env.js'

export function getHealth(_req, res) {
  res.status(200).json({
    success: true,
    message: 'RoomDekho API is running',
    data: {
      status: 'ok',
      environment: env.nodeEnv,
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    },
  })
}
