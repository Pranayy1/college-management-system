const jwt = require("jsonwebtoken");
const { checkStudentPasswordGate } = require("../utils/studentPasswordPolicy");

/*
  Simple Auth Middleware + Student Password Policy Gate
*/

module.exports = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }

  req.admin = decoded;
  req.user = decoded;

  try {
    const gate = await checkStudentPasswordGate(decoded, req);
    if (gate.blocked) {
      return res.status(403).json({
        message: "Password change required before accessing student resources",
        code: "PASSWORD_CHANGE_REQUIRED",
        reason: gate.reason
      });
    }
    req._studentPasswordGateChecked = true;
    next();
  } catch (error) {
    console.error("Student password gate error:", error);
    return res.status(500).json({ message: "Authentication check failed" });
  }
};