import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createMessageController } from '../src/controllers/messageController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { Message, serializeMessage } from '../src/models/Message.js'
import {
  persistMessage,
} from '../src/services/messageService.js'
import { createSocketServer } from '../src/socket/socketServer.js'
import {
  parseConversationListQuery,
  parseMessageHistoryQuery,
  validateCreateMessageBody,
} from '../src/utils/messageValidation.js'

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    const val = doc[key]
    if (cond === null) {
      if (val !== null && val !== undefined) return false
    } else if (String(val) !== String(cond)) {
      return false
    }
  }
  return true
}

function createInMemoryEnquiryModel(seedEnquiries = [], listingsById = {}, usersById = {}) {
  const store = seedEnquiries.map((item) => ({ ...item }))

  function populateDoc(doc, fields = []) {
    if (!doc) return null
    const copy = { ...doc }
    if (fields.includes('listingId')) {
      const listing = listingsById[String(doc.listingId)]
      copy.listingId = listing ? { ...listing } : null
    }
    if (fields.includes('renterId')) {
      const u = usersById[String(doc.renterId)]
      copy.renterId = u ? { _id: u._id, fullName: u.fullName, city: u.city || '', avatarUrl: u.avatarUrl || '' } : doc.renterId
    }
    if (fields.includes('ownerId')) {
      const u = usersById[String(doc.ownerId)]
      copy.ownerId = u ? { _id: u._id, fullName: u.fullName, city: u.city || '', avatarUrl: u.avatarUrl || '' } : doc.ownerId
    }
    return copy
  }

  function makeQuery(items, isSingle = false) {
    let result = [...items]
    const populateFields = []

    const execute = async () => {
      if (isSingle) return result[0] ? populateDoc(result[0], populateFields) : null
      return result.map((doc) => populateDoc(doc, populateFields))
    }

    const chain = {
      sort(spec = {}) {
        const entries = Object.entries(spec)
        result.sort((a, b) => {
          for (const [field, dir] of entries) {
            const av = a[field] instanceof Date ? a[field].getTime() : a[field]
            const bv = b[field] instanceof Date ? b[field].getTime() : b[field]
            if (av < bv) return -1 * dir
            if (av > bv) return 1 * dir
          }
          return 0
        })
        return chain
      },
      populate(field) {
        populateFields.push(field)
        return chain
      },
      then(resolve, reject) {
        return execute().then(resolve, reject)
      },
    }
    return chain
  }

  return {
    getStore: () => store,
    find: (filter = {}) => makeQuery(store.filter((doc) => matchesFilter(doc, filter))),
    findById: (id) => makeQuery(store.filter((doc) => String(doc._id) === String(id)), true),
    findOneAndUpdate(filter = {}, update = {}) {
      const idx = store.findIndex((doc) => matchesFilter(doc, filter))
      if (idx === -1) return makeQuery([], true)
      const next = {
        ...store[idx],
        ...(update.$set || {}),
        updatedAt: new Date(),
      }
      store[idx] = next
      return makeQuery([next], true)
    },
  }
}

function createInMemoryMessageModel(seedMessages = [], usersById = {}) {
  const store = seedMessages.map((item) => ({ ...item }))
  let seq = 1
  let beforeCreateHook = null
  let simulateRace11000 = false

  function populateDoc(doc, fields = []) {
    if (!doc) return null
    const copy = { ...doc }
    if (fields.includes('senderId')) {
      const u = usersById[String(doc.senderId)]
      copy.senderId = u ? { _id: u._id, fullName: u.fullName, city: u.city || '', avatarUrl: u.avatarUrl || '' } : doc.senderId
    }
    return copy
  }

  function makeQuery(items, isSingle = false) {
    let result = [...items]
    let skipCount = 0
    let limitCount = null
    const populateFields = []

    const execute = async () => {
      if (isSingle) return result[0] ? populateDoc(result[0], populateFields) : null
      const end = limitCount === null ? undefined : skipCount + limitCount
      return result.slice(skipCount, end).map((doc) => populateDoc(doc, populateFields))
    }

    const chain = {
      sort(spec = {}) {
        const entries = Object.entries(spec)
        result.sort((a, b) => {
          for (const [field, dir] of entries) {
            const av = a[field] instanceof Date ? a[field].getTime() : a[field]
            const bv = b[field] instanceof Date ? b[field].getTime() : b[field]
            if (av < bv) return -1 * dir
            if (av > bv) return 1 * dir
          }
          return 0
        })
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
      populate(field) {
        populateFields.push(field)
        return chain
      },
      then(resolve, reject) {
        return execute().then(resolve, reject)
      },
    }
    return chain
  }

  return {
    getStore: () => store,
    setBeforeCreateHook: (fn) => {
      beforeCreateHook = fn
    },
    setSimulateRace11000: (val) => {
      simulateRace11000 = val
    },
    find: (filter = {}) => makeQuery(store.filter((doc) => matchesFilter(doc, filter))),
    findOne: (filter = {}) => {
      const matched = store.filter((doc) => matchesFilter(doc, filter))
      return makeQuery(matched, true)
    },
    async countDocuments(filter = {}) {
      return store.filter((doc) => matchesFilter(doc, filter)).length
    },
    async create(doc) {
      if (beforeCreateHook) beforeCreateHook(doc)
      if (simulateRace11000) {
        simulateRace11000 = false
        const err = new Error('Duplicate key error')
        err.code = 11000
        throw err
      }
      if (doc.clientMessageId) {
        const dup = store.find(
          (item) =>
            String(item.enquiryId) === String(doc.enquiryId) &&
            String(item.senderId) === String(doc.senderId) &&
            item.clientMessageId === doc.clientMessageId,
        )
        if (dup) {
          const err = new Error('Duplicate key error')
          err.code = 11000
          throw err
        }
      }
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...doc,
        createdAt: new Date(Date.now() + seq++),
        updatedAt: new Date(Date.now() + seq),
      }
      store.push(created)
      return created
    },
    async updateMany(filter = {}, update = {}) {
      let modifiedCount = 0
      for (let i = 0; i < store.length; i += 1) {
        if (matchesFilter(store[i], filter)) {
          store[i] = { ...store[i], ...(update.$set || {}) }
          modifiedCount += 1
        }
      }
      return { modifiedCount }
    },
  }
}

function buildTestHarness() {
  const renterA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-a',
    fullName: 'Renter A',
    city: 'Indore',
    email: 'private-renterA@example.com',
    phone: '9999900001',
    role: 'renter',
    status: 'active',
  }
  const renterB = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-b',
    fullName: 'Renter B',
    city: 'Bhopal',
    email: 'private-renterB@example.com',
    role: 'renter',
    status: 'active',
  }
  const ownerA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-owner-a',
    fullName: 'Owner A',
    city: 'Indore',
    email: 'private-ownerA@example.com',
    phone: '9999900002',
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
  const suspendedUser = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-suspended',
    fullName: 'Suspended User',
    email: 'suspended@example.com',
    role: 'renter',
    status: 'suspended',
  }

  const usersByUid = {
    'uid-renter-a': renterA,
    'uid-renter-b': renterB,
    'uid-owner-a': ownerA,
    'uid-admin': adminUser,
    'uid-suspended': suspendedUser,
  }
  const usersById = Object.fromEntries(
    Object.values(usersByUid).map((u) => [String(u._id), u]),
  )

  const listingA = {
    _id: new mongoose.Types.ObjectId(),
    ownerId: ownerA._id,
    title: 'Sunny Room in Vijay Nagar',
    category: 'room',
    rent: 5500,
    deposit: 5500,
    location: { city: 'Indore', locality: 'Vijay Nagar' },
    images: [],
    availabilityStatus: 'available',
    moderationStatus: 'active',
  }

  const openEnquiry = {
    _id: new mongoose.Types.ObjectId(),
    listingId: listingA._id,
    renterId: renterA._id,
    ownerId: ownerA._id,
    message: 'Interested in visiting this Saturday.',
    status: 'pending',
    ownerResponse: '',
    createdAt: new Date('2026-12-24T10:00:00.000Z'),
    updatedAt: new Date('2026-12-24T10:00:00.000Z'),
  }
  const closedEnquiry = {
    _id: new mongoose.Types.ObjectId(),
    listingId: listingA._id,
    renterId: renterB._id,
    ownerId: ownerA._id,
    message: 'Is this still open?',
    status: 'closed',
    ownerResponse: 'Already closed.',
    createdAt: new Date('2026-12-23T10:00:00.000Z'),
    updatedAt: new Date('2026-12-23T12:00:00.000Z'),
  }

  const seedMessages = [
    {
      _id: new mongoose.Types.ObjectId(),
      enquiryId: openEnquiry._id,
      senderId: renterA._id,
      recipientId: ownerA._id,
      body: 'Hello, is 5 PM convenient for a visit?',
      clientMessageId: 'seed-1',
      readAt: null,
      createdAt: new Date('2026-12-24T10:05:00.000Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      enquiryId: openEnquiry._id,
      senderId: renterA._id,
      recipientId: ownerA._id,
      body: 'Also, is two-wheeler parking covered?',
      clientMessageId: 'seed-2',
      readAt: null,
      createdAt: new Date('2026-12-24T10:06:00.000Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      enquiryId: closedEnquiry._id,
      senderId: ownerA._id,
      recipientId: renterB._id,
      body: 'Sorry, this room is already occupied.',
      clientMessageId: 'seed-3',
      readAt: null,
      createdAt: new Date('2026-12-23T11:00:00.000Z'),
    },
  ]

  const enquiryModel = createInMemoryEnquiryModel(
    [openEnquiry, closedEnquiry],
    { [String(listingA._id)]: listingA },
    usersById,
  )
  const messageModel = createInMemoryMessageModel(seedMessages, usersById)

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

  const app = express()
  app.use(express.json())
  const emitted = []
  const fakeIo = {
    to(room) {
      const targets = [room]
      const chain = {
        to(extra) {
          targets.push(extra)
          return chain
        },
        emit(event, payload) {
          emitted.push({ targets, event, payload })
        },
      }
      return chain
    },
  }
  app.set('io', fakeIo)

  const controller = createMessageController({
    EnquiryModel: enquiryModel,
    MessageModel: messageModel,
  })
  const router = express.Router()
  router.use(verifyToken, attachUser, requireRole('renter', 'owner'))
  router.get('/unread-count', controller.getUnreadCount)
  router.get('/conversations', controller.getConversations)
  router.get('/conversations/:enquiryId/messages', controller.getMessages)
  router.post('/conversations/:enquiryId/messages', controller.sendMessage)
  router.patch('/conversations/:enquiryId/read', controller.markRead)
  app.use('/api/messages', router)
  app.use(errorHandler)

  return {
    app,
    emitted,
    usersByUid,
    renterA,
    renterB,
    ownerA,
    openEnquiry,
    closedEnquiry,
    enquiryModel,
    messageModel,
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

describe('Message model & validation', () => {
  it('enforces required fields, max length, and indexes including unique clientMessageId', async () => {
    const empty = new Message({})
    await assert.rejects(() => empty.validate())

    const indexes = Message.schema.indexes()
    const clientDedup = indexes.find(
      ([fields, opts]) =>
        fields.enquiryId === 1 &&
        fields.senderId === 1 &&
        fields.clientMessageId === 1 &&
        opts?.unique === true,
    )
    assert.ok(clientDedup, 'Expected unique partial index on clientMessageId')
  })

  it('rejects empty messages, >2000 chars, and client-supplied senderId/recipientId', () => {
    assert.throws(() => validateCreateMessageBody({ body: '   ' }), /empty/i)
    assert.throws(() => validateCreateMessageBody({ body: 'a'.repeat(2001) }), /2000/i)
    assert.throws(
      () => validateCreateMessageBody({ body: 'hi', senderId: 'spoofed' }),
      /not allowed/i,
    )
    assert.throws(
      () => validateCreateMessageBody({ body: 'hi', recipientId: 'spoofed' }),
      /not allowed/i,
    )
    assert.deepEqual(
      validateCreateMessageBody({ body: '  Hello owner  ', clientMessageId: 'cid-1' }),
      { body: 'Hello owner', clientMessageId: 'cid-1' },
    )
    assert.throws(() => parseMessageHistoryQuery({ limit: 99 }), /between 1 and 50/i)
    assert.throws(() => parseConversationListQuery({ status: 'weird' }), /pending, responded, or closed/i)
  })

  it('omits private sender email/phone in serializer', () => {
    const result = serializeMessage({
      _id: new mongoose.Types.ObjectId(),
      enquiryId: new mongoose.Types.ObjectId(),
      senderId: {
        _id: new mongoose.Types.ObjectId(),
        fullName: 'Safe Sender',
        city: 'Indore',
        email: 'secret@example.com',
        phone: '9999999999',
      },
      recipientId: new mongoose.Types.ObjectId(),
      body: 'Hello!',
      readAt: null,
      createdAt: new Date(),
    })
    assert.equal('email' in result.sender, false)
    assert.equal('phone' in result.sender, false)
  })
})

describe('Messaging REST APIs', () => {
  it('blocks unauthenticated, admin, suspended users, and non-participants', async () => {
    const { app, openEnquiry } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      assert.equal((await fetch(`${baseUrl}/api/messages/conversations`)).status, 401)
      assert.equal(
        (
          await fetch(`${baseUrl}/api/messages/unread-count`, {
            headers: { Authorization: 'Bearer uid-admin' },
          })
        ).status,
        403,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/messages/unread-count`, {
            headers: { Authorization: 'Bearer uid-suspended' },
          })
        ).status,
        403,
      )
      // Renter B is NOT a participant in openEnquiry (Renter A <-> Owner A)
      assert.equal(
        (
          await fetch(`${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`, {
            headers: { Authorization: 'Bearer uid-renter-b' },
          })
        ).status,
        403,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`, {
            method: 'POST',
            headers: {
              Authorization: 'Bearer uid-renter-b',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ body: 'Trying to inject message!' }),
          })
        ).status,
        403,
      )
    })
  })

  it('lists conversations with unread counts, fetches history chronologically, and marks messages read', async () => {
    const { app, openEnquiry, closedEnquiry, emitted } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const ownerUnreadRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
        headers: { Authorization: 'Bearer uid-owner-a' },
      })
      assert.equal((await ownerUnreadRes.json()).data.unreadCount, 2)

      const convRes = await fetch(`${baseUrl}/api/messages/conversations`, {
        headers: { Authorization: 'Bearer uid-owner-a' },
      })
      const convBody = await convRes.json()
      assert.equal(convBody.data.totalUnread, 2)
      assert.equal(convBody.data.items.length, 2)
      const openConv = convBody.data.items.find(
        (item) => item.enquiryId === String(openEnquiry._id),
      )
      assert.equal(openConv.unreadCount, 2)
      assert.equal(openConv.counterpart.fullName, 'Renter A')
      assert.equal('email' in openConv.counterpart, false)

      // Paginated history returns chronological order
      const histRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages?page=1&limit=10`,
        { headers: { Authorization: 'Bearer uid-owner-a' } },
      )
      const histBody = await histRes.json()
      assert.equal(histBody.data.messages.length, 2)
      assert.match(histBody.data.messages[0].body, /5 PM/)
      assert.match(histBody.data.messages[1].body, /parking/)

      // Closed enquiry remains readable by participant
      const closedHistRes = await fetch(
        `${baseUrl}/api/messages/conversations/${closedEnquiry._id}/messages`,
        { headers: { Authorization: 'Bearer uid-renter-b' } },
      )
      assert.equal(closedHistRes.status, 200)
      assert.equal((await closedHistRes.json()).data.messages.length, 1)

      // Mark read clears unread count & emits single deduplicated messages:read to both participants + enquiry room
      const readRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/read`,
        {
          method: 'PATCH',
          headers: { Authorization: 'Bearer uid-owner-a' },
        },
      )
      assert.equal(readRes.status, 200)
      const readBody = await readRes.json()
      assert.equal(readBody.data.modifiedCount, 2)
      assert.equal(readBody.data.readerUnreadCount, 0)
      assert.equal(readBody.data.conversationUnreadCount, 0)
      assert.ok(readBody.data.readerId)

      const readEvents = emitted.filter((evt) => evt.event === 'messages:read')
      assert.equal(readEvents.length, 1)
      assert.ok(readEvents[0].targets.includes(`enquiry:${openEnquiry._id}`))
      assert.ok(readEvents[0].targets.includes(`user:${readBody.data.readerId}`))
      assert.equal(readEvents[0].payload.readerUnreadCount, 0)
      assert.equal(readEvents[0].payload.conversationUnreadCount, 0)

      // Sender's read indicator and recipient's DB unread count stay accurate after refresh
      const afterHistRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`,
        { headers: { Authorization: 'Bearer uid-owner-a' } },
      )
      const afterHistBody = await afterHistRes.json()
      assert.ok(afterHistBody.data.messages.every((m) => Boolean(m.readAt)))

      const afterUnreadRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
        headers: { Authorization: 'Bearer uid-owner-a' },
      })
      assert.equal((await afterUnreadRes.json()).data.unreadCount, 0)

      // Renter B's separate unread message in closedEnquiry remains unaffected
      const renterBUnreadRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
        headers: { Authorization: 'Bearer uid-renter-b' },
      })
      assert.equal((await renterBUnreadRes.json()).data.unreadCount, 1)
    })
  })

  it('persists messages, emits live events, deduplicates clientMessageId, and blocks closed enquiries', async () => {
    const { app, emitted, messageModel, openEnquiry, closedEnquiry, renterA, ownerA } =
      buildTestHarness()
    await withServer(app, async (baseUrl) => {
      // Closed enquiry blocks new messages
      const closedPost = await fetch(
        `${baseUrl}/api/messages/conversations/${closedEnquiry._id}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer uid-renter-b',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ body: 'Can I still send a message?' }),
        },
      )
      assert.equal(closedPost.status, 403)
      assert.equal((await closedPost.json()).error.code, 'ENQUIRY_CLOSED')

      // Tampered senderId rejected
      const spoofRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ body: 'Spoof attempt', senderId: String(renterA._id) }),
        },
      )
      assert.equal(spoofRes.status, 400)

      // Renter message on pending enquiry must NOT change status or emit enquiry:statusUpdated
      const renterFirstRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer uid-renter-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            body: 'Just following up before my visit.',
            clientMessageId: 'msg-renter-1',
          }),
        },
      )
      assert.equal(renterFirstRes.status, 201)
      const renterFirstBody = await renterFirstRes.json()
      assert.equal(renterFirstBody.data.enquiryStatus, 'pending')
      assert.equal(renterFirstBody.data.statusChanged, false)
      assert.equal(
        emitted.filter((evt) => evt.event === 'enquiry:statusUpdated').length,
        0,
      )

      // Valid owner-to-renter message persisted before broadcast AND auto-promotes pending -> responded
      let persistedBeforeEmit = false
      const emitsBeforeOwnerReply = emitted.length
      messageModel.setBeforeCreateHook(() => {
        persistedBeforeEmit = emitted.length === emitsBeforeOwnerReply
      })
      const sendRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            body: 'Yes, 5 PM works and parking is covered.',
            clientMessageId: 'msg-unique-1',
          }),
        },
      )
      assert.equal(sendRes.status, 201)
      const sendBody = await sendRes.json()
      assert.equal(persistedBeforeEmit, true)
      assert.equal(sendBody.data.message.senderId, String(ownerA._id))
      assert.equal(sendBody.data.message.recipientId, String(renterA._id))
      assert.equal(sendBody.data.enquiryStatus, 'responded')
      assert.equal(sendBody.data.statusChanged, true)
      assert.ok(emitted.some((evt) => evt.event === 'message:new'))
      const convUpdatedEvt = emitted
        .filter((evt) => evt.event === 'conversation:updated')
        .at(-1)
      assert.ok(convUpdatedEvt)
      assert.ok(convUpdatedEvt.targets.includes(`user:${renterA._id}`))
      assert.ok(convUpdatedEvt.targets.includes(`user:${ownerA._id}`))
      assert.equal(convUpdatedEvt.payload.conversationUnreadCount, 1)
      assert.equal(convUpdatedEvt.payload.recipientUnreadCount, 1)
      assert.equal(convUpdatedEvt.payload.enquiryStatus, 'responded')
      assert.equal(convUpdatedEvt.payload.statusChanged, true)

      const statusEvts = emitted.filter((evt) => evt.event === 'enquiry:statusUpdated')
      assert.equal(statusEvts.length, 1)
      assert.equal(statusEvts[0].payload.status, 'responded')
      assert.equal(statusEvts[0].payload.previousStatus, 'pending')
      assert.equal(statusEvts[0].payload.source, 'message')
      assert.ok(statusEvts[0].targets.includes(`enquiry:${openEnquiry._id}`))
      assert.ok(statusEvts[0].targets.includes(`user:${renterA._id}`))
      assert.ok(statusEvts[0].targets.includes(`user:${ownerA._id}`))

      // Second message increments authoritative unread counts (1 -> 2) and preserves responded status
      const secondSendRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            body: 'Let me know when you start.',
            clientMessageId: 'msg-unique-2',
          }),
        },
      )
      const secondSendBody = await secondSendRes.json()
      assert.equal(secondSendBody.data.enquiryStatus, 'responded')
      assert.equal(secondSendBody.data.statusChanged, false)
      assert.equal(
        emitted.filter((evt) => evt.event === 'enquiry:statusUpdated').length,
        1,
      )
      const secondConvEvt = emitted
        .filter((evt) => evt.event === 'conversation:updated')
        .at(-1)
      assert.equal(secondConvEvt.payload.conversationUnreadCount, 2)
      assert.equal(secondConvEvt.payload.recipientUnreadCount, 2)
      assert.equal(secondConvEvt.payload.enquiryStatus, 'responded')
      assert.equal(secondConvEvt.payload.statusChanged, false)

      // Duplicate submission ignored cleanly (no second broadcast)
      const beforeDupEmitCount = emitted.length
      const dupRes = await fetch(
        `${baseUrl}/api/messages/conversations/${openEnquiry._id}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            body: 'Yes, 5 PM works and parking is covered.',
            clientMessageId: 'msg-unique-1',
          }),
        },
      )
      assert.equal(dupRes.status, 200)
      const dupBody = await dupRes.json()
      assert.equal(dupBody.data.duplicate, true)
      assert.equal(dupBody.data.statusChanged, false)
      assert.equal(emitted.length, beforeDupEmitCount)
    })
  })
})

describe('Socket.IO server authentication & participation', () => {
  it('verifies Firebase tokens on handshake and enforces participation + closed-enquiry rules on events', async () => {
    const { usersByUid, enquiryModel, messageModel, openEnquiry, closedEnquiry, renterB, ownerA } =
      buildTestHarness()
    const httpServer = createServer()
    const io = createSocketServer(httpServer, {
      verifyToken: async (token) => {
        const user = usersByUid[token]
        if (!user) throw new Error('Invalid token')
        return { uid: user.firebaseUid }
      },
      findUserByFirebaseUid: async (uid) => usersByUid[uid] || null,
      EnquiryModel: enquiryModel,
      MessageModel: messageModel,
    })

    try {
      // Test registered handshake middleware directly
      const middlewareFns = io.sockets._fns
      assert.equal(middlewareFns.length, 1)
      const authMiddleware = middlewareFns[0]

      const runAuth = (token) =>
        new Promise((resolve) => {
          const fakeSocket = { handshake: { auth: token ? { token } : {} }, data: {} }
          authMiddleware(fakeSocket, (err) => resolve({ err, socket: fakeSocket }))
        })

      assert.equal((await runAuth('')).err?.data?.code, 'AUTH_MISSING_TOKEN')
      assert.equal((await runAuth('bad-token')).err?.data?.code, 'AUTH_INVALID_TOKEN')
      assert.equal((await runAuth('uid-suspended')).err?.data?.code, 'ACCOUNT_SUSPENDED')
      assert.equal((await runAuth('uid-admin')).err?.data?.code, 'FORBIDDEN')

      const validOwnerAuth = await runAuth('uid-owner-a')
      assert.equal(validOwnerAuth.err, undefined)
      assert.equal(String(validOwnerAuth.socket.data.user._id), String(ownerA._id))

      // Verify persistMessage ignores any spoofing & blocks closed enquiry (shared by socket handler)
      await assert.rejects(
        () =>
          persistMessage({
            enquiryId: closedEnquiry._id,
            user: renterB,
            rawBody: { body: 'Trying to message closed enquiry' },
            EnquiryModel: enquiryModel,
            MessageModel: messageModel,
          }),
        (err) => err.code === 'ENQUIRY_CLOSED',
      )

      await assert.rejects(
        () =>
          persistMessage({
            enquiryId: openEnquiry._id,
            user: renterB,
            rawBody: { body: 'Trying as outsider' },
            EnquiryModel: enquiryModel,
            MessageModel: messageModel,
          }),
        (err) => err.code === 'FORBIDDEN',
      )
    } finally {
      io.close()
      httpServer.close()
    }
  })

  it('auto-promotes pending -> responded on first owner Socket.IO message:send and emits enquiry:statusUpdated', async () => {
    const {
      usersByUid,
      enquiryModel,
      messageModel,
      openEnquiry,
      closedEnquiry,
      renterA,
      ownerA,
    } = buildTestHarness()
    const httpServer = createServer()
    const io = createSocketServer(httpServer, {
      verifyToken: async (token) => {
        const user = usersByUid[token]
        if (!user) throw new Error('Invalid token')
        return { uid: user.firebaseUid }
      },
      findUserByFirebaseUid: async (uid) => usersByUid[uid] || null,
      EnquiryModel: enquiryModel,
      MessageModel: messageModel,
    })

    const emitted = []
    io.to = (room) => {
      const targets = [room]
      const chain = {
        to(extra) {
          targets.push(extra)
          return chain
        },
        emit(event, payload) {
          emitted.push({ targets, event, payload })
        },
      }
      return chain
    }

    function connectFakeSocket(user) {
      const handlers = new Map()
      const fakeSocket = {
        data: { user },
        joinedRooms: [],
        join: async (room) => {
          fakeSocket.joinedRooms.push(room)
        },
        leave: async () => {},
        on(event, fn) {
          handlers.set(event, fn)
        },
      }
      const connectionHandlers = io.sockets.listeners('connection')
      assert.ok(connectionHandlers.length >= 1, 'Expected Socket.IO connection handler')
      connectionHandlers[0](fakeSocket)
      return {
        socket: fakeSocket,
        emitEvent: (event, payload) =>
          new Promise((resolve) => {
            const fn = handlers.get(event)
            fn(payload, (ack) => resolve(ack))
          }),
      }
    }

    try {
      const renterConn = connectFakeSocket(renterA)
      const ownerConn = connectFakeSocket(ownerA)

      // 1. Renter socket message keeps status pending and does not emit enquiry:statusUpdated
      const renterAck = await renterConn.emitEvent('message:send', {
        enquiryId: String(openEnquiry._id),
        body: 'Looking forward to hearing back!',
        clientMessageId: 'sock-r1',
      })
      assert.equal(renterAck.ok, true)
      assert.equal(renterAck.data.enquiryStatus, 'pending')
      assert.equal(renterAck.data.statusChanged, false)
      assert.equal(
        emitted.filter((evt) => evt.event === 'enquiry:statusUpdated').length,
        0,
      )

      // 2. First owner socket message auto-transitions pending -> responded and broadcasts status update
      const ownerAck1 = await ownerConn.emitEvent('message:send', {
        enquiryId: String(openEnquiry._id),
        body: 'Sure, please visit tomorrow at 5 PM.',
        clientMessageId: 'sock-o1',
      })
      assert.equal(ownerAck1.ok, true)
      assert.equal(ownerAck1.data.enquiryStatus, 'responded')
      assert.equal(ownerAck1.data.statusChanged, true)

      const statusEvts = emitted.filter((evt) => evt.event === 'enquiry:statusUpdated')
      assert.equal(statusEvts.length, 1)
      assert.equal(statusEvts[0].payload.status, 'responded')
      assert.equal(statusEvts[0].payload.previousStatus, 'pending')
      assert.equal(statusEvts[0].payload.source, 'message')
      assert.ok(statusEvts[0].targets.includes(`enquiry:${openEnquiry._id}`))
      assert.ok(statusEvts[0].targets.includes(`user:${renterA._id}`))
      assert.ok(statusEvts[0].targets.includes(`user:${ownerA._id}`))

      // 3. Subsequent owner & renter socket messages preserve responded status
      const ownerAck2 = await ownerConn.emitEvent('message:send', {
        enquiryId: String(openEnquiry._id),
        body: 'Sharing parking entry instructions.',
        clientMessageId: 'sock-o2',
      })
      assert.equal(ownerAck2.ok, true)
      assert.equal(ownerAck2.data.enquiryStatus, 'responded')
      assert.equal(ownerAck2.data.statusChanged, false)

      const renterAck2 = await renterConn.emitEvent('message:send', {
        enquiryId: String(openEnquiry._id),
        body: 'Thanks, see you tomorrow!',
        clientMessageId: 'sock-r2',
      })
      assert.equal(renterAck2.ok, true)
      assert.equal(renterAck2.data.enquiryStatus, 'responded')
      assert.equal(renterAck2.data.statusChanged, false)
      assert.equal(
        emitted.filter((evt) => evt.event === 'enquiry:statusUpdated').length,
        1,
      )

      // 4. Closed enquiry remains blocked over Socket.IO
      const closedAck = await ownerConn.emitEvent('message:send', {
        enquiryId: String(closedEnquiry._id),
        body: 'Trying to message closed thread.',
        clientMessageId: 'sock-closed',
      })
      assert.equal(closedAck.ok, false)
      assert.equal(closedAck.error.code, 'ENQUIRY_CLOSED')
    } finally {
      io.close()
      httpServer.close()
    }
  })

  it('never overwrites a concurrently closed enquiry during owner reply persistence', async () => {
    const { enquiryModel, messageModel, openEnquiry, ownerA } = buildTestHarness()
    messageModel.setBeforeCreateHook(() => {
      // Simulate owner closing enquiry in another tab between read and conditional update
      const store = enquiryModel.getStore()
      const target = store.find((item) => String(item._id) === String(openEnquiry._id))
      if (target) target.status = 'closed'
    })

    const result = await persistMessage({
      enquiryId: openEnquiry._id,
      user: ownerA,
      rawBody: { body: 'In-flight reply racing with close', clientMessageId: 'race-1' },
      EnquiryModel: enquiryModel,
      MessageModel: messageModel,
    })

    assert.equal(result.statusChanged, false)
    assert.equal(result.enquiryStatus, 'closed')
    const finalDoc = await enquiryModel.findById(openEnquiry._id)
    assert.equal(finalDoc.status, 'closed')
  })
})
