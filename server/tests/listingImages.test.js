import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createListingController } from '../src/controllers/listingController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import {
  handleListingImageUpload,
  hasValidImageSignature,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_LISTING,
} from '../src/middleware/upload.js'
import { createCloudinaryService } from '../src/services/cloudinaryService.js'

const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])
const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])
const WEBP_HEADER = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'binary')

function createTestMediaApp({ initialImages = [], failDbUpdate = false } = {}) {
  const ownerAId = new mongoose.Types.ObjectId()
  const ownerBId = new mongoose.Types.ObjectId()
  const renterId = new mongoose.Types.ObjectId()
  const listingId = new mongoose.Types.ObjectId()

  const users = [
    { _id: ownerAId, firebaseUid: 'uid-a', fullName: 'Owner A', role: 'owner', status: 'active' },
    { _id: ownerBId, firebaseUid: 'uid-b', fullName: 'Owner B', role: 'owner', status: 'active' },
    { _id: renterId, firebaseUid: 'uid-r', fullName: 'Renter', role: 'renter', status: 'active' },
  ]
  const usersByUid = Object.fromEntries(users.map((u) => [u.firebaseUid, u]))
  const tokens = {
    'owner-a': { uid: 'uid-a', email: 'a@example.com' },
    'owner-b': { uid: 'uid-b', email: 'b@example.com' },
    renter: { uid: 'uid-r', email: 'r@example.com' },
  }

  const store = [
    {
      _id: listingId,
      ownerId: ownerAId,
      title: 'Test Room for Cloudinary Uploads',
      description: 'Clean furnished single room for automated upload tests.',
      category: 'room',
      rent: 9500,
      deposit: 19000,
      location: { city: 'Pune', locality: 'Wakad', address: '' },
      facilities: ['wifi'],
      images: initialImages.map((img) => ({ ...img })),
      availabilityStatus: 'available',
      moderationStatus: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]

  const ListingModel = {
    store,
    async findById(id) {
      return store.find((item) => String(item._id) === String(id)) || null
    },
    async findByIdAndUpdate(id, update) {
      if (failDbUpdate) {
        throw new Error('Simulated DB write failure')
      }
      const target = store.find((item) => String(item._id) === String(id))
      if (!target) return null
      if (update.$push?.images?.$each) {
        target.images.push(...update.$push.images.$each)
      }
      if (update.$pull?.images?.publicId) {
        target.images = target.images.filter(
          (img) => img.publicId !== update.$pull.images.publicId,
        )
      }
      return target
    },
    async findByIdAndDelete(id) {
      const idx = store.findIndex((item) => String(item._id) === String(id))
      if (idx === -1) return null
      const [removed] = store.splice(idx, 1)
      return removed
    },
  }

  const uploadedCalls = []
  const deletedSingleCalls = []
  const deletedBatchCalls = []
  let counter = 1

  const mediaService = {
    async uploadImageBuffer(buffer, { folder }) {
      const publicId = `${folder}/mock-img-${counter++}`
      uploadedCalls.push({ size: buffer.length, folder, publicId })
      return {
        url: `https://res.cloudinary.com/demo/image/upload/${publicId}.jpg`,
        publicId,
      }
    },
    async deleteImage(publicId) {
      deletedSingleCalls.push(publicId)
      return { result: 'ok' }
    },
    async deleteImages(publicIds) {
      deletedBatchCalls.push([...publicIds])
      return { deleted: publicIds.length, failed: 0 }
    },
  }

  const verifyFirebaseToken = createVerifyFirebaseToken({
    verifyToken: async (token) => {
      if (!tokens[token]) {
        const err = new Error('invalid')
        err.code = 'auth/invalid-id-token'
        throw err
      }
      return tokens[token]
    },
  })
  const attachUser = createAttachUser({
    findUserByFirebaseUid: async (uid) => usersByUid[uid] || null,
  })
  const authenticate = [verifyFirebaseToken, attachUser]
  const ctrl = createListingController({ ListingModel, mediaService })

  const app = express()
  app.use(express.json())
  app.post(
    '/api/listings/:id/images',
    ...authenticate,
    requireRole('owner'),
    ctrl.requireListingOwner,
    handleListingImageUpload,
    ctrl.uploadListingImages,
  )
  app.delete(
    '/api/listings/:id/images',
    ...authenticate,
    requireRole('owner'),
    ctrl.deleteListingImage,
  )
  app.delete(
    '/api/listings/:id',
    ...authenticate,
    requireRole('owner'),
    ctrl.deleteListing,
  )
  app.use(errorHandler)

  return {
    app,
    store,
    listingId: String(listingId),
    uploadedCalls,
    deletedSingleCalls,
    deletedBatchCalls,
  }
}

async function withServer(app, fn) {
  const srv = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
  })
  const { port } = srv.address()
  try {
    return await fn(`http://127.0.0.1:${port}`)
  } finally {
    await new Promise((resolve) => srv.close(resolve))
  }
}

describe('Image magic-byte validation', () => {
  it('accepts valid JPEG, PNG, and WebP signatures', () => {
    assert.equal(hasValidImageSignature(JPEG_HEADER, 'image/jpeg'), true)
    assert.equal(hasValidImageSignature(PNG_HEADER, 'image/png'), true)
    assert.equal(hasValidImageSignature(WEBP_HEADER, 'image/webp'), true)
  })

  it('rejects spoofed files and short buffers', () => {
    assert.equal(hasValidImageSignature(Buffer.from('<html>not an image</html>'), 'image/jpeg'), false)
    assert.equal(hasValidImageSignature(PNG_HEADER, 'image/jpeg'), false)
    assert.equal(hasValidImageSignature(Buffer.from([0xff, 0xd8]), 'image/jpeg'), false)
  })
})

describe('cloudinaryService', () => {
  it('uploads buffer and cleans up multiple images via mock SDK', async () => {
    const destroyed = []
    const service = createCloudinaryService({
      getClient: () => ({
        uploader: {
          upload_stream(_opts, cb) {
            return {
              end(buf) {
                assert.ok(buf.length > 0)
                cb(null, { secure_url: 'https://res.cloudinary.com/demo/test.jpg', public_id: 'roomdekho/test' })
              },
            }
          },
          async destroy(id) {
            destroyed.push(id)
            return { result: 'ok' }
          },
        },
      }),
    })

    const uploaded = await service.uploadImageBuffer(JPEG_HEADER, { folder: 'roomdekho/test' })
    assert.equal(uploaded.publicId, 'roomdekho/test')
    assert.equal(uploaded.url, 'https://res.cloudinary.com/demo/test.jpg')

    const cleanup = await service.deleteImages(['a', 'a', 'b', ''])
    assert.deepEqual(cleanup, { deleted: 2, failed: 0 })
    assert.deepEqual(destroyed, ['a', 'b'])
  })
})

describe('Listing image upload, removal & delete cleanup APIs', () => {
  it('rejects unauthenticated, renter, and cross-owner uploads before uploading', async () => {
    const ctx = createTestMediaApp()
    await withServer(ctx.app, async (base) => {
      const form = new FormData()
      form.append('images', new Blob([JPEG_HEADER], { type: 'image/jpeg' }), 'room.jpg')

      const unauth = await fetch(`${base}/api/listings/${ctx.listingId}/images`, { method: 'POST', body: form })
      assert.equal(unauth.status, 401)

      const renterRes = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer renter' },
        body: form,
      })
      assert.equal(renterRes.status, 403)

      const wrongOwner = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-b' },
        body: form,
      })
      assert.equal(wrongOwner.status, 403)
      assert.equal(ctx.uploadedCalls.length, 0)
    })
  })

  it('rejects unsupported MIME types, spoofed content, oversized files, and >8 total images', async () => {
    const ctx = createTestMediaApp({
      initialImages: Array.from({ length: MAX_IMAGES_PER_LISTING - 1 }, (_, i) => ({
        url: `https://example.com/${i}.jpg`,
        publicId: `roomdekho/existing-${i}`,
      })),
    })

    await withServer(ctx.app, async (base) => {
      // Bad MIME type
      const badMime = new FormData()
      badMime.append('images', new Blob(['hello'], { type: 'text/plain' }), 'note.txt')
      const badMimeRes = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-a' },
        body: badMime,
      })
      assert.equal(badMimeRes.status, 400)
      assert.equal((await badMimeRes.json()).error.code, 'INVALID_FILE_TYPE')

      // Spoofed magic bytes
      const spoof = new FormData()
      spoof.append('images', new Blob([Buffer.from('not really a jpeg file')], { type: 'image/jpeg' }), 'fake.jpg')
      const spoofRes = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-a' },
        body: spoof,
      })
      assert.equal(spoofRes.status, 400)
      assert.equal((await spoofRes.json()).error.code, 'INVALID_FILE_TYPE')

      // Oversized (> 5 MB)
      const huge = Buffer.alloc(MAX_IMAGE_SIZE_BYTES + 10, 0x00)
      JPEG_HEADER.copy(huge, 0)
      const bigForm = new FormData()
      bigForm.append('images', new Blob([huge], { type: 'image/jpeg' }), 'huge.jpg')
      const bigRes = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-a' },
        body: bigForm,
      })
      assert.equal(bigRes.status, 400)
      assert.equal((await bigRes.json()).error.code, 'FILE_TOO_LARGE')

      // Exceeds total 8 images per listing (already has 7, uploading 2)
      const tooMany = new FormData()
      tooMany.append('images', new Blob([JPEG_HEADER], { type: 'image/jpeg' }), '1.jpg')
      tooMany.append('images', new Blob([PNG_HEADER], { type: 'image/png' }), '2.png')
      const tooManyRes = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-a' },
        body: tooMany,
      })
      assert.equal(tooManyRes.status, 400)
      assert.equal((await tooManyRes.json()).error.code, 'TOO_MANY_IMAGES')
      assert.equal(ctx.uploadedCalls.length, 0)
    })
  })

  it('uploads multiple valid images and stores URLs + publicIds', async () => {
    const ctx = createTestMediaApp()
    await withServer(ctx.app, async (base) => {
      const form = new FormData()
      form.append('images', new Blob([JPEG_HEADER], { type: 'image/jpeg' }), 'a.jpg')
      form.append('images', new Blob([PNG_HEADER], { type: 'image/png' }), 'b.png')
      form.append('images', new Blob([WEBP_HEADER], { type: 'image/webp' }), 'c.webp')

      const res = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-a' },
        body: form,
      })
      const body = await res.json()
      assert.equal(res.status, 200)
      assert.equal(body.data.uploadedCount, 3)
      assert.equal(body.data.listing.images.length, 3)
      assert.equal(ctx.store[0].images.length, 3)
      assert.ok(ctx.store[0].images[0].url.startsWith('https://'))
      assert.ok(ctx.store[0].images[0].publicId.includes(ctx.listingId))
    })
  })

  it('rolls back uploaded Cloudinary images when MongoDB update fails', async () => {
    const ctx = createTestMediaApp({ failDbUpdate: true })
    await withServer(ctx.app, async (base) => {
      const form = new FormData()
      form.append('images', new Blob([JPEG_HEADER], { type: 'image/jpeg' }), 'a.jpg')

      const res = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'POST',
        headers: { Authorization: 'Bearer owner-a' },
        body: form,
      })
      assert.equal(res.status, 500)
      assert.equal(ctx.uploadedCalls.length, 1)
      assert.equal(ctx.deletedBatchCalls.length, 1)
      assert.equal(ctx.deletedBatchCalls[0][0], ctx.uploadedCalls[0].publicId)
    })
  })

  it('removes a single image only when owner matches and publicId belongs to the listing', async () => {
    const ctx = createTestMediaApp({
      initialImages: [
        { url: 'https://res.cloudinary.com/demo/1.jpg', publicId: 'roomdekho/listings/img-1' },
        { url: 'https://res.cloudinary.com/demo/2.jpg', publicId: 'roomdekho/listings/img-2' },
      ],
    })

    await withServer(ctx.app, async (base) => {
      const badUrl = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer owner-a', 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId: 'https://res.cloudinary.com/demo/1.jpg' }),
      })
      assert.equal(badUrl.status, 400)

      const wrongOwner = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer owner-b', 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId: 'roomdekho/listings/img-1' }),
      })
      assert.equal(wrongOwner.status, 403)

      const foreignImage = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer owner-a', 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId: 'roomdekho/other-listing/img-99' }),
      })
      assert.equal(foreignImage.status, 404)

      const okRes = await fetch(`${base}/api/listings/${ctx.listingId}/images`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer owner-a', 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId: 'roomdekho/listings/img-1' }),
      })
      assert.equal(okRes.status, 200)
      assert.deepEqual(ctx.deletedSingleCalls, ['roomdekho/listings/img-1'])
      assert.equal(ctx.store[0].images.length, 1)
      assert.equal(ctx.store[0].images[0].publicId, 'roomdekho/listings/img-2')
    })
  })

  it('cleans up all Cloudinary images when deleting a listing', async () => {
    const ctx = createTestMediaApp({
      initialImages: [
        { url: 'https://res.cloudinary.com/demo/1.jpg', publicId: 'roomdekho/del-1' },
        { url: 'https://res.cloudinary.com/demo/2.jpg', publicId: 'roomdekho/del-2' },
      ],
    })

    await withServer(ctx.app, async (base) => {
      const res = await fetch(`${base}/api/listings/${ctx.listingId}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer owner-a' },
      })
      const body = await res.json()
      assert.equal(res.status, 200)
      assert.equal(ctx.store.length, 0)
      assert.deepEqual(ctx.deletedBatchCalls, [['roomdekho/del-1', 'roomdekho/del-2']])
      assert.deepEqual(body.data.imageCleanup, { deleted: 2, failed: 0 })
    })
  })
})
