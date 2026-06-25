require('dotenv').config()
const express = require('express')
const Databaseconnection = require('./app/config/db')
const cors = require('cors')
const app = express()
Databaseconnection()
app.use(express.json())
app.use(cors())
//Router
const bcrypt = require("bcryptjs");




const Router = require('./app/router/Index')
app.use(Router)
const PORT = 9898;
 app.listen(PORT,()=>{
    console.log("Server connection successfully",PORT)
})
