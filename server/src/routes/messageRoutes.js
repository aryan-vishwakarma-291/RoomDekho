import { Router } from 'express'
import {
  getConversations,
  getMessages,
  getUnreadCount,
  markRead,
  sendMessage,
} from '../controllers/messageController.js'
import { authenticate, requireRole } from '../middleware/authorization.js'
import { messageWriteLimiter } from '../middleware/rateLimit.js'

const router = Router()

// Enquiry-based messaging is strictly for active renter and owner accounts.
router.use(...authenticate, requireRole('renter', 'owner'))

router.get('/unread-count', getUnreadCount)
router.get('/conversations', getConversations)
router.get('/conversations/:enquiryId/messages', getMessages)
router.post('/conversations/:enquiryId/messages', messageWriteLimiter, sendMessage)
router.patch('/conversations/:enquiryId/read', markRead)

export default router
