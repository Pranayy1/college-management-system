const db = require("../config/db");
const bcrypt = require("bcrypt");
const {
  verifyPassword,
  validateNewPassword
} = require("../utils/studentPasswordPolicy");

exports.getDashboard = async (req, res) => {

  try {

    const email = req.user.email;

    const result = await db.query(
        "SELECT firstname, lastname, rollnumber, Courcecode, semoryear, profilePic FROM students WHERE emailid = $1",
        [email]
    );

    const rows = result.rows;

    if (rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json(rows[0]);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error loading dashboard" });
  }

};


exports.updatePassword = async (req, res) => {
  try {
    const email = req.user.email;
    const { currentPassword, password, newPassword } = req.body || {};
    const targetPassword = newPassword || password;

    if (!currentPassword || !targetPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }

    const { rows } = await db.query(
      "SELECT password FROM students WHERE LOWER(emailid) = LOWER($1) LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    const isMatch = await verifyPassword(currentPassword, rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const validation = await validateNewPassword(targetPassword, {
      currentPassword,
      storedPasswordHash: rows[0].password
    });
    if (!validation.valid) {
      return res.status(400).json({ message: validation.message });
    }

    const hashedPassword = await bcrypt.hash(targetPassword, 10);

    await db.query(
        "UPDATE students SET password = $1, password_changed_at = NOW() WHERE LOWER(emailid) = LOWER($2)",
        [hashedPassword, email]
    );

    res.json({ message: "Password updated successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Password update failed" });
  }
};


exports.updateDOB = async (req, res) => {
  try {
    const email = req.user.email;
    const { dateofbirth } = req.body;

    if (!dateofbirth) {
      return res.status(400).json({ message: "Date of birth is required" });
    }

    await db.query(
        "UPDATE students SET dateofbirth = $1 WHERE emailid = $2",
        [dateofbirth, email]
    );

    res.json({ message: "DOB updated successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "DOB update failed" });
  }
};