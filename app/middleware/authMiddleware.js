const jwt = require("jsonwebtoken");
const UserModel = require("../model/Usermodel");

const protect = async (req, res, next) => {
  try {
    let token;
    
    // Check for authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.headers.authorization) {
      token = req.headers.authorization;
    }

    if (!token) {
      return res.status(401).json({
        status: false,
        message: "Not authorized to access this route, token is missing",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    // Get user from token
    const user = await UserModel.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        status: false,
        message: "User belonging to this token no longer exists",
      });
    }

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(403).json({
        status: false,
        message: "Your account has been blocked by the administrator",
      });
    }

    // Optional email verification check
    if (!user.is_verifyed) {
      return res.status(403).json({
        status: false,
        message: "Please verify your email address to access this resource",
      });
    }

    // Set user on request
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth Middleware Error:", error);
    return res.status(401).json({
      status: false,
      message: "Not authorized, token verification failed",
    });
  }
};

const restrictToOwner = (req, res, next) => {
  if (req.user && req.user.role === "owner") {
    next();
  } else {
    return res.status(403).json({
      status: false,
      message: "Access forbidden: Only restaurant owners are allowed",
    });
  }
};

const restrictToAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({
      status: false,
      message: "Access forbidden: Only administrators are allowed",
    });
  }
};

module.exports = { protect, restrictToOwner, restrictToAdmin };
