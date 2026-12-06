const express = require("express");
const router = express.Router();

const { getStudentAttendance } = require("../controllers/studentAttendanceController");
const verifyToken = require("../middleware/authMiddleware");
const roleAuth = require("../middleware/roleAuthMiddleware");

router.get("/attendance", verifyToken, roleAuth(["student"]), getStudentAttendance);

module.exports = router;
