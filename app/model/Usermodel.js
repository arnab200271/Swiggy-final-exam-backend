const mongoose = require('mongoose')
const schema = mongoose.Schema

const Authschema = new schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    image: {
      type: String,
    },
    public_Id: {
      type: String,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "admin","owner"],
      default: "user",
    },
    is_verifyed: {
       type:Boolean,
       default:false
    },
     verificationToken: String,
     isBlocked: {
        type: Boolean,
        default: false
     },
  },
  {
    timestamps: true,
  },
);
const useSchema = mongoose.model("user",Authschema)
module.exports = useSchema