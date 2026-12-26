import multer from 'multer'

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB per image
export const MAX_IMAGES_PER_LISTING = 8

function createUploadError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

export function hasValidImageSignature(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false

  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }

  if (mimetype === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    )
  }

  if (mimetype === 'image/webp') {
    return (
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    )
  }

  return false
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_IMAGES_PER_LISTING,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        createUploadError(
          400,
          'INVALID_FILE_TYPE',
          'Only JPEG, PNG, and WebP images are allowed.',
        ),
      )
    }
    return cb(null, true)
  },
})

export function handleListingImageUpload(req, res, next) {
  upload.array('images', MAX_IMAGES_PER_LISTING)(req, res, (err) => {
    if (!err) {
      return next()
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          createUploadError(
            400,
            'FILE_TOO_LARGE',
            `Each image must be ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB or smaller.`,
          ),
        )
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          createUploadError(
            400,
            'TOO_MANY_FILES',
            `Upload up to ${MAX_IMAGES_PER_LISTING} images using the "images" field.`,
          ),
        )
      }
      return next(createUploadError(400, 'UPLOAD_ERROR', err.message))
    }

    return next(err)
  })
}
