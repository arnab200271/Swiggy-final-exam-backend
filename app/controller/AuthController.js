const UserModel = require("../model/Usermodel");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cloudinary = require("../utils/Cloudinery.config");
const crypto = require("crypto");
const sendmail = require("../utils/Sendemail");
class Authcontroller {
  //register
  async register(req, res) {
    try {
      const { name, email, password } = req.body;
      //console.log(req.body)
      //filed required
      if (!name || !email || !password) {
        return res.status(400).json({
          status: false,
          message: "All fields are required",
        });
      }
      //dublicate email finding
      const existemail = await UserModel.findOne({ email });
      if (existemail) {
        return res.status(400).json({
          status: false,
          message: "Email alredy exist",
        });
      }
      //file uplod to cloudinery
      let image_url = "";
      let public_id = "";
      if (req.file) {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: "swigyimage",
        });
        ((image_url = result.secure_url), (public_id = result.secure_url));
      }
      // password hasging
      const salt = await bcrypt.genSalt(10);
      const hasging = await bcrypt.hash(password, salt);
      //genarate token
      const token = crypto.randomBytes(32).toString("hex");
      //create users
      const users = new UserModel({
        name,
        email,
        password: hasging,
        image: image_url,
        public_Id: public_id,
        verificationToken: token,
      });
      await users.save();
      sendmail(users, token);
      return res.status(200).json({
        status: true,
        data: users,
        message: "Registration successfully A verify link send to your email",
      });
    } catch (error) {
      console.log(error);
      return res.status(500).json({
        status: false,
        message: "Internel server error",
      });
    }
  }
  //verify
  async verification(req, res) {
    try {
      const { token } = req.query;

      // Frontend URL — change port if your Vite dev server runs on a different port
      const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5174";

      // Find user by token
      const users = await UserModel.findOne({ verificationToken: token });
      if (!users) {
        // Redirect to login with error flag
        return res.redirect(`${FRONTEND_URL}/login?verified=false&reason=invalid`);
      }

      // Already verified
      if (users.is_verifyed) {
        return res.redirect(`${FRONTEND_URL}/login?verified=already`);
      }

      // Mark as verified
      users.is_verifyed = true;
      users.verificationToken = null;
      await users.save();

      // ✅ Redirect to frontend login page with success flag
      return res.redirect(`${FRONTEND_URL}/login?verified=true`);
    } catch (error) {
      const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5174";
      return res.redirect(`${FRONTEND_URL}/login?verified=false&reason=error`);
    }
  }
  //login
  async login(req, res) {
    try {
      const { email, password } = req.body;
      //check email existing
      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(404).json({
          status: false,
          message: "user not found",
        });
      }
      // pass word matching
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({
          status: false,
          message: "Invilid credential or user not found",
        });
      }
      // Check if user is blocked
      if (user.isBlocked) {
        return res.status(403).json({
          status: false,
          message: "Your account has been blocked by the administrator",
        });
      }
      //token genarate
      const token = await jwt.sign(
        {
          id: user._id,
          name: user.name,
          email: user.email,
          password: user.password,
          image: user.image,
          role: user.role,
        },
        process.env.JWT_SECRET_KEY,
        {
          expiresIn: "24h",
        },
      );

      return res.status(200).json({
        status: true,
        message: "Login successfully",
        data: {
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
        },
        token,
      });
    } catch (error) {
      return res.status(500).json({
        status: false,
        message: "Internel server error",
      });
    }
  }
}
module.exports = new Authcontroller();
