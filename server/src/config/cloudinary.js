import { v2 as cloudinary } from 'cloudinary'
import { env, isCloudinaryConfigured } from './env.js'

let configured = false

function createConfigError(message) {
  const error = new Error(message)
  error.statusCode = 503
  error.code = 'MEDIA_NOT_CONFIGURED'
  return error
}

export function initializeCloudinary() {
  if (configured) {
    return cloudinary
  }

  if (!isCloudinaryConfigured()) {
    if (env.isProduction) {
      throw createConfigError(
        'Cloudinary credentials are missing in production environment.',
      )
    }
    console.warn(
      '[cloudinary] CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET is not set. Image uploads deferred.',
    )
    return null
  }

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  })

  configured = true
  console.log('[cloudinary] Cloudinary SDK configured.')
  return cloudinary
}

export function getCloudinaryClient() {
  const client = initializeCloudinary()
  if (!client) {
    throw createConfigError(
      'Image upload service is not configured on the server.',
    )
  }
  return client
}
