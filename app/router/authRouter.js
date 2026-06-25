const express = require('express')
 const router = express.Router()
const authcontroller = require('../controller/AuthController')
const upload = require('../utils/Cloudinery.upload')
 //Auth Router
 router.post("/register",upload.single("image"),authcontroller.register)
 router.get("/verify",authcontroller.verification)
 router.post("/login",authcontroller.login)

 module.exports = router