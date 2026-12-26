import { getCloudinaryClient } from '../config/cloudinary.js'

export function createCloudinaryService({
  getClient = getCloudinaryClient,
} = {}) {
  async function uploadImageBuffer(buffer, { folder = 'roomdekho/listings' } = {}) {
    const client = getClient()

    return new Promise((resolve, reject) => {
      const uploadStream = client.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error) {
            return reject(error)
          }
          if (!result?.secure_url || !result?.public_id) {
            return reject(new Error('Cloudinary returned an incomplete upload response.'))
          }
          return resolve({
            url: result.secure_url,
            publicId: result.public_id,
          })
        },
      )

      uploadStream.end(buffer)
    })
  }

  async function deleteImage(publicId) {
    if (!publicId || typeof publicId !== 'string') {
      return { result: 'skipped' }
    }
    const client = getClient()
    return client.uploader.destroy(publicId, { resource_type: 'image' })
  }

  async function deleteImages(publicIds = []) {
    const validIds = [...new Set(publicIds.filter((id) => typeof id === 'string' && id.trim()))]
    if (validIds.length === 0) {
      return { deleted: 0, failed: 0 }
    }

    const results = await Promise.allSettled(validIds.map((id) => deleteImage(id)))
    let deleted = 0
    let failed = 0

    for (const outcome of results) {
      if (outcome.status === 'fulfilled') {
        deleted += 1
      } else {
        failed += 1
        console.error('[cloudinary] Failed to delete remote image:', outcome.reason?.message)
      }
    }

    return { deleted, failed }
  }

  return {
    uploadImageBuffer,
    deleteImage,
    deleteImages,
  }
}

export const cloudinaryService = createCloudinaryService()
