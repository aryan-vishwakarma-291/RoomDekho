import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Ensure server/.env loads whether run from repo root or server/.
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const [{ connectDB, disconnectDB }, { User }] = await Promise.all([
  import('../config/db.js'),
  import('../models/User.js'),
])

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function parseEmailArg(argv) {
  const idx = argv.indexOf('--email')
  if (idx !== -1 && argv[idx + 1]) {
    return argv[idx + 1].trim().toLowerCase()
  }
  const inline = argv.find((arg) => arg.startsWith('--email='))
  if (inline) {
    return inline.slice('--email='.length).trim().toLowerCase()
  }
  return ''
}

async function run() {
  const email = parseEmailArg(process.argv.slice(2))
  if (!email || !EMAIL_REGEX.test(email)) {
    console.error(
      '[admin:promote] Usage: npm --prefix server run admin:promote -- --email user@example.com',
    )
    process.exitCode = 1
    return
  }

  const connected = await connectDB()
  if (!connected) {
    console.error('[admin:promote] MONGODB_URI is required to run this script.')
    process.exitCode = 1
    return
  }

  try {
    const user = await User.findOne({ email }).select('_id fullName email role status')
    if (!user) {
      console.error(
        `[admin:promote] No MongoDB user found with email "${email}". Register/log in once first so the profile exists.`,
      )
      process.exitCode = 1
      return
    }

    if (user.role === 'admin') {
      console.log(
        `[admin:promote] User "${user.email}" (${user._id.toString()}) is already an admin (status: ${user.status}).`,
      )
      return
    }

    user.role = 'admin'
    await user.save()

    console.log(
      `[admin:promote] Promoted "${user.email}" (${user._id.toString()}) to role "admin" (status: ${user.status}).`,
    )
  } finally {
    await disconnectDB()
  }
}

run().catch((error) => {
  console.error('[admin:promote] Failed:', error.message)
  process.exitCode = 1
})
