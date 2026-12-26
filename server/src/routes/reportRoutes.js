import { Router } from 'express'
import { createReport } from '../controllers/reportController.js'
import { authenticate } from '../middleware/authorization.js'
import { reportWriteLimiter } from '../middleware/rateLimit.js'

const router = Router()

router.post('/', reportWriteLimiter, ...authenticate, createReport)

export default router
