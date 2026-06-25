const express = require('express')
const router = express.Router()
const authRouter = require('../router/authRouter')
const ownerRouter = require('../router/ownerRouter')
const customerRouter = require('../router/customerRouter')
const adminRouter = require('../router/adminRouter')

router.use("/api/v1", authRouter)
router.use("/api/v1/owner", ownerRouter)
router.use("/api/v1", customerRouter)
router.use("/api/v1/admin", adminRouter)

module.exports = router