const express = require("express");
const router = express.Router();
const path = require("path");
const multer = require("multer");
const attendanceController = require("../controllers/attendanceController");
const authMiddleware = require("../middleware/authMiddleware");
const roleAuth = require("../middleware/roleAuthMiddleware");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedExt = [".xlsx", ".xls"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedExt.includes(ext)) {
    return cb(new Error("Only Excel files are allowed"));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
});

const adminOrFaculty = roleAuth(["admin", "faculty"]);

router.get("/students", authMiddleware, adminOrFaculty, attendanceController.getStudents);
router.get("/", authMiddleware, adminOrFaculty, attendanceController.getAttendanceByDate);
router.get("/dates", authMiddleware, adminOrFaculty, attendanceController.getAttendanceDates);
router.post("/", authMiddleware, adminOrFaculty, attendanceController.saveAttendance);
router.patch("/holiday", authMiddleware, adminOrFaculty, attendanceController.setAttendanceHoliday);
router.delete("/", authMiddleware, adminOrFaculty, attendanceController.deleteAttendance);
router.get("/report", authMiddleware, adminOrFaculty, attendanceController.getReport);

router.post("/import", authMiddleware, adminOrFaculty, upload.single("file"), attendanceController.importAttendance);

router.get("/template", authMiddleware, adminOrFaculty, attendanceController.downloadAttendanceTemplate);

module.exports = router;
