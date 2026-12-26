import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createFavoriteController } from '../src/controllers/favoriteController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { Favorite, serializeFavorite } from '../src/models/Favorite.js'

function createInMemoryListingModel(seedListings = [], usersById = {}) {
  const store = seedListings.map((item) => ({ ...item }))

  const populateOwner = (doc) => {
    if (!doc) return null
    const owner = usersById[String(doc.ownerId)]
    if (!owner) return doc
    return {
      ...doc,
      ownerId: {
        _id: owner._id,
        fullName: owner.fullName,
        city: owner.city || '',
        avatarUrl: owner.avatarUrl || '',
      },
    }
  }

  return {
    getById: (id) => store.find((item) => String(item._id) === String(id)) || null,
    removeById: (id) => {
      const idx = store.findIndex((item) => String(item._id) === String(id))
      if (idx !== -1) store.splice(idx, 1)
    },
    findOne(filter = {}) {
      const match =
        store.find(
          (item) =>
            String(item._id) === String(filter._id) &&
            (!filter.moderationStatus ||
              item.moderationStatus === filter.moderationStatus),
        ) || null
      return {
        async populate() {
          return populateOwner(match)
        },
        then(resolve, reject) {
          return Promise.resolve(match).then(resolve, reject)
        },
      }
    },
  }
}

function createInMemoryFavoriteModel(seedFavorites = [], listingModel = null, usersById = {}) {
  const store = seedFavorites.map((item) => ({ ...item }))
  let simulateRace11000 = false

  function sortItems(items, spec = {}) {
    const entries = Object.entries(spec)
    return [...items].sort((a, b) => {
      for (const [field, dir] of entries) {
        const av = a[field] instanceof Date ? a[field].getTime() : a[field]
        const bv = b[field] instanceof Date ? b[field].getTime() : b[field]
        if (av < bv) return -1 * dir
        if (av > bv) return 1 * dir
      }
      return 0
    })
  }

  function makeQuery(filter = {}) {
    let items = store.filter((item) => String(item.userId) === String(filter.userId))
    let shouldPopulate = false
    let skipCount = 0
    let limitCount = items.length

    const execute = async () => {
      let sliced = items.slice(skipCount, skipCount + limitCount)
      if (shouldPopulate && listingModel) {
        sliced = sliced.map((fav) => {
          const listing = listingModel.getById(fav.listingId)
          if (!listing) {
            return { ...fav, listingId: null }
          }
          const owner = usersById[String(listing.ownerId)]
          return {
            ...fav,
            listingId: {
              ...listing,
              ownerId: owner
                ? {
                    _id: owner._id,
                    fullName: owner.fullName,
                    city: owner.city || '',
                    avatarUrl: owner.avatarUrl || '',
                  }
                : listing.ownerId,
            },
          }
        })
      }
      return sliced
    }

    const chain = {
      sort(spec) {
        items = sortItems(items, spec)
        return chain
      },
      skip(n) {
        skipCount = n
        return chain
      },
      limit(n) {
        limitCount = n
        return chain
      },
      select() {
        return chain
      },
      populate() {
        shouldPopulate = true
        return chain
      },
      then(resolve, reject) {
        return execute().then(resolve, reject)
      },
    }
    return chain
  }

  return {
    setSimulateRace11000(val) {
      simulateRace11000 = val
    },
    getStore: () => store,
    find: (filter) => makeQuery(filter),
    async countDocuments(filter = {}) {
      return store.filter((item) => String(item.userId) === String(filter.userId)).length
    },
    async findOne(filter = {}) {
      return (
        store.find(
          (item) =>
            String(item.userId) === String(filter.userId) &&
            String(item.listingId) === String(filter.listingId),
        ) || null
      )
    },
    async create(doc) {
      if (simulateRace11000) {
        simulateRace11000 = false
        const err = new Error('Duplicate key error')
        err.code = 11000
        throw err
      }
      const duplicate = store.find(
        (item) =>
          String(item.userId) === String(doc.userId) &&
          String(item.listingId) === String(doc.listingId),
      )
      if (duplicate) {
        const err = new Error('Duplicate key error')
        err.code = 11000
        throw err
      }
      const created = {
        _id: new mongoose.Types.ObjectId(),
        userId: doc.userId,
        listingId: doc.listingId,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      store.push(created)
      return created
    },
    async findOneAndDelete(filter = {}) {
      const idx = store.findIndex(
        (item) =>
          String(item.userId) === String(filter.userId) &&
          String(item.listingId) === String(filter.listingId),
      )
      if (idx === -1) return null
      const [removed] = store.splice(idx, 1)
      return removed
    },
  }
}

function buildTestHarness() {
  const renterA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-a',
    fullName: 'Renter A',
    email: 'renterA@example.com',
    role: 'renter',
    status: 'active',
  }
  const renterB = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-b',
    fullName: 'Renter B',
    email: 'renterB@example.com',
    role: 'renter',
    status: 'active',
  }
  const ownerA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-owner-a',
    fullName: 'Owner A',
    email: 'private-owner@example.com',
    phone: '+91 98765 43210',
    city: 'Indore',
    role: 'owner',
    status: 'active',
  }
  const adminUser = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-admin',
    fullName: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    status: 'active',
  }
  const suspendedRenter = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-suspended',
    fullName: 'Suspended Renter',
    email: 'suspended@example.com',
    role: 'renter',
    status: 'suspended',
  }

  const usersByUid = {
    'uid-renter-a': renterA,
    'uid-renter-b': renterB,
    'uid-owner-a': ownerA,
    'uid-admin': adminUser,
    'uid-suspended': suspendedRenter,
  }
  const usersById = Object.fromEntries(
    Object.values(usersByUid).map((u) => [String(u._id), u]),
  )

  const activeListing = {
    _id: new mongoose.Types.ObjectId(),
    ownerId: ownerA._id,
    title: 'Active Room in Vijay Nagar',
    description: 'Clean single room with attached bath and steady water supply.',
    category: 'room',
    rent: 5500,
    deposit: 5500,
    location: { city: 'Indore', locality: 'Vijay Nagar', address: '' },
    facilities: ['wifi', 'parking'],
    images: [],
    availabilityStatus: 'available',
    moderationStatus: 'active',
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
    updatedAt: new Date('2026-12-20T00:00:00.000Z'),
  }
  const occupiedListing = {
    ...activeListing,
    _id: new mongoose.Types.ObjectId(),
    title: 'Occupied Flat in Bhopal',
    availabilityStatus: 'occupied',
    location: { city: 'Bhopal', locality: 'MP Nagar', address: '' },
  }
  const hiddenListing = {
    ...activeListing,
    _id: new mongoose.Types.ObjectId(),
    title: 'Hidden Moderated Listing',
    moderationStatus: 'hidden',
  }
  const deletedListingId = new mongoose.Types.ObjectId()

  const listingModel = createInMemoryListingModel(
    [activeListing, occupiedListing, hiddenListing],
    usersById,
  )
  const favoriteModel = createInMemoryFavoriteModel(
    [
      {
        _id: new mongoose.Types.ObjectId(),
        userId: renterA._id,
        listingId: hiddenListing._id,
        createdAt: new Date('2026-12-22T00:00:00.000Z'),
      },
      {
        _id: new mongoose.Types.ObjectId(),
        userId: renterA._id,
        listingId: deletedListingId,
        createdAt: new Date('2026-12-23T00:00:00.000Z'),
      },
      {
        _id: new mongoose.Types.ObjectId(),
        userId: renterB._id,
        listingId: activeListing._id,
        createdAt: new Date('2026-12-24T00:00:00.000Z'),
      },
    ],
    listingModel,
    usersById,
  )

  const verifyToken = createVerifyFirebaseToken({
    verifyToken: async (token) => {
      const user = usersByUid[token]
      if (!user) {
        const err = new Error('Invalid token')
        err.code = 'auth/argument-error'
        throw err
      }
      return { uid: user.firebaseUid, email: user.email }
    },
  })
  const attachUser = createAttachUser({
    findUserByFirebaseUid: async (uid) => usersByUid[uid] || null,
  })
  const controller = createFavoriteController({
    FavoriteModel: favoriteModel,
    ListingModel: listingModel,
  })

  const app = express()
  app.use(express.json())
  const router = express.Router()
  router.use(verifyToken, attachUser, requireRole('renter'))
  router.get('/ids', controller.getFavoriteIds)
  router.get('/', controller.getFavorites)
  router.post('/:listingId', controller.addFavorite)
  router.delete('/:listingId', controller.removeFavorite)
  app.use('/api/favorites', router)
  app.use(errorHandler)

  return {
    app,
    favoriteModel,
    listingModel,
    activeListing,
    occupiedListing,
    hiddenListing,
    deletedListingId,
    renterA,
    renterB,
  }
}

async function withServer(app, run) {
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  try {
    await run(baseUrl)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

describe('Favorite model & serializer', () => {
  it('enforces required refs and defines unique compound index', async () => {
    const empty = new Favorite({})
    await assert.rejects(() => empty.validate())

    const indexes = Favorite.schema.indexes()
    const uniqueCompound = indexes.find(
      ([fields, opts]) =>
        fields.userId === 1 && fields.listingId === 1 && opts?.unique === true,
    )
    assert.ok(uniqueCompound, 'Expected unique { userId: 1, listingId: 1 } index')
  })

  it('serializes active, hidden, and deleted listings safely without leaking owner PII', () => {
    const ownerId = new mongoose.Types.ObjectId()
    const userId = new mongoose.Types.ObjectId()
    const listingId = new mongoose.Types.ObjectId()

    const active = serializeFavorite({
      _id: new mongoose.Types.ObjectId(),
      userId,
      listingId: {
        _id: listingId,
        ownerId: {
          _id: ownerId,
          fullName: 'Safe Owner',
          city: 'Indore',
          avatarUrl: '',
          email: 'secret@example.com',
          phone: '9999999999',
        },
        title: 'Safe Room',
        description: 'A safe test description for serialization checks.',
        category: 'room',
        rent: 5000,
        deposit: 5000,
        location: { city: 'Indore', locality: 'Palasia', address: '' },
        facilities: ['wifi'],
        images: [],
        availabilityStatus: 'available',
        moderationStatus: 'active',
      },
      createdAt: new Date(),
    })

    assert.equal(active.isAvailable, true)
    assert.equal(active.unavailableReason, null)
    assert.equal(active.listing.owner.fullName, 'Safe Owner')
    assert.equal('email' in active.listing.owner, false)
    assert.equal('phone' in active.listing.owner, false)

    const hidden = serializeFavorite({
      _id: new mongoose.Types.ObjectId(),
      userId,
      listingId: { _id: listingId, title: 'Hidden', moderationStatus: 'hidden' },
      createdAt: new Date(),
    })
    assert.equal(hidden.isAvailable, false)
    assert.equal(hidden.unavailableReason, 'unavailable')
    assert.equal(hidden.listing, null)

    const deleted = serializeFavorite({
      _id: new mongoose.Types.ObjectId(),
      userId,
      listingId: null,
      createdAt: new Date(),
    })
    assert.equal(deleted.isAvailable, false)
    assert.equal(deleted.unavailableReason, 'deleted')
    assert.equal(deleted.listing, null)
  })
})

describe('Favorites API authorization & CRUD', () => {
  it('blocks unauthenticated, owner, admin, and suspended users', async () => {
    const { app, activeListing } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const noAuth = await fetch(`${baseUrl}/api/favorites`)
      assert.equal(noAuth.status, 401)

      for (const badToken of ['uid-owner-a', 'uid-admin', 'uid-suspended']) {
        const getRes = await fetch(`${baseUrl}/api/favorites`, {
          headers: { Authorization: `Bearer ${badToken}` },
        })
        assert.equal(getRes.status, 403)

        const idsRes = await fetch(`${baseUrl}/api/favorites/ids`, {
          headers: { Authorization: `Bearer ${badToken}` },
        })
        assert.equal(idsRes.status, 403)

        const postRes = await fetch(`${baseUrl}/api/favorites/${activeListing._id}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${badToken}` },
        })
        assert.equal(postRes.status, 403)

        const delRes = await fetch(`${baseUrl}/api/favorites/${activeListing._id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${badToken}` },
        })
        assert.equal(delRes.status, 403)
      }
    })
  })

  it('lists only own favourites and handles deleted/hidden listings safely', async () => {
    const { app, hiddenListing, deletedListingId } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/favorites?page=1&limit=10`, {
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(res.status, 200)
      const body = await res.json()
      assert.equal(body.data.pagination.total, 2)
      assert.equal(body.data.items.length, 2)

      const deletedItem = body.data.items.find(
        (item) => item.listingId === String(deletedListingId),
      )
      assert.ok(deletedItem)
      assert.equal(deletedItem.isAvailable, false)
      assert.equal(deletedItem.unavailableReason, 'deleted')
      assert.equal(deletedItem.listing, null)

      const hiddenItem = body.data.items.find(
        (item) => item.listingId === String(hiddenListing._id),
      )
      assert.ok(hiddenItem)
      assert.equal(hiddenItem.isAvailable, false)
      assert.equal(hiddenItem.unavailableReason, 'unavailable')
      assert.equal(hiddenItem.listing, null)

      const badLimit = await fetch(`${baseUrl}/api/favorites?limit=99`, {
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(badLimit.status, 400)
    })
  })

  it('saves active/occupied listings, prevents duplicates (409 & race 11000), and rejects invalid/hidden IDs', async () => {
    const { app, favoriteModel, activeListing, occupiedListing, hiddenListing } =
      buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const badId = await fetch(`${baseUrl}/api/favorites/not-an-id`, {
        method: 'POST',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(badId.status, 400)

      const hiddenRes = await fetch(`${baseUrl}/api/favorites/${hiddenListing._id}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(hiddenRes.status, 404)

      const createRes = await fetch(`${baseUrl}/api/favorites/${activeListing._id}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(createRes.status, 201)
      const createdBody = await createRes.json()
      assert.equal(createdBody.data.favorite.isAvailable, true)
      assert.equal(createdBody.data.favorite.listing.id, String(activeListing._id))

      // Duplicate check
      const dupRes = await fetch(`${baseUrl}/api/favorites/${activeListing._id}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(dupRes.status, 409)
      const dupBody = await dupRes.json()
      assert.equal(dupBody.error.code, 'ALREADY_FAVORITED')

      // Concurrent duplicate key race (11000)
      favoriteModel.setSimulateRace11000(true)
      const raceRes = await fetch(`${baseUrl}/api/favorites/${occupiedListing._id}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(raceRes.status, 409)

      // Occupied but active listing can be saved
      const occupiedRes = await fetch(`${baseUrl}/api/favorites/${occupiedListing._id}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(occupiedRes.status, 201)
      const occupiedBody = await occupiedRes.json()
      assert.equal(occupiedBody.data.favorite.listing.availabilityStatus, 'occupied')
    })
  })

  it('enforces per-user isolation on delete and allows removing deleted listings', async () => {
    const { app, activeListing, deletedListingId } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      // Renter A cannot delete Renter B's favourite
      const crossDelete = await fetch(`${baseUrl}/api/favorites/${activeListing._id}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(crossDelete.status, 404)

      // Renter A CAN remove a deleted listing from their own favourites
      const removeDeleted = await fetch(
        `${baseUrl}/api/favorites/${deletedListingId}`,
        {
          method: 'DELETE',
          headers: { Authorization: 'Bearer uid-renter-a' },
        },
      )
      assert.equal(removeDeleted.status, 200)

      // Verify Renter B's favourite is still intact
      const bIdsRes = await fetch(`${baseUrl}/api/favorites/ids`, {
        headers: { Authorization: 'Bearer uid-renter-b' },
      })
      assert.equal(bIdsRes.status, 200)
      const bIds = await bIdsRes.json()
      assert.deepEqual(bIds.data.listingIds, [String(activeListing._id)])
    })
  })
})
