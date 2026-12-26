import { Router } from 'express'
import { getMe, syncUser, updateMe } from '../controllers/userController.js'
import { verifyFirebaseToken } from '../middleware/auth.js'
import { attachUser } from '../middleware/authorization.js'
import { authSyncLimiter } from '../middleware/rateLimit.js'

const router = Router()

router.post('/sync', authSyncLimiter, verifyFirebaseToken, syncUser)
router.get('/me', verifyFirebaseToken, attachUser, getMe)
router.patch('/me', verifyFirebaseToken, attachUser, updateMe)

export default router
