// MERGED CONTROLLER
// Preserves profile/password-policy and admin CRUD logic from File 1.
// Uses robust Excel import/date/header/error handling from File 2.

const db = require("../config/db");
const bcrypt = require("bcrypt");
const XLSX = require("xlsx");
const ExcelJS = require("exceljs");
const { validateNewPassword } = require("../utils/studentPasswordPolicy");

const {
  STUDENT_IMAGE_BUCKET,
  uploadProfileImage,
  getProfileImageUrl,
  removeProfileImage
} = require("../services/profileImageStorage");

// ============================
// Get Student Profile
// ============================

exports.getStudentProfile = async (req, res) => {
  try {
    const email = req.user.email;

    const result = await db.query(
      "SELECT * FROM students WHERE emailid = $1",
      [email]
    );

    const rows = result.rows;

    if (rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json({
      ...rows[0],
      profilepic: getProfileImageUrl(
        STUDENT_IMAGE_BUCKET,
        rows[0].profilepic
      )
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching profile" });
  }
};

// ============================
// Get Student Subjects
// ============================

exports.getStudentSubjects = async (req, res) => {
  try {
    const email = req.user.email;

    const studentResult = await db.query(
      "SELECT courcecode, semoryear FROM students WHERE emailid = $1",
      [email]
    );

    const student = studentResult.rows;

    if (student.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    const { courcecode, semoryear } = student[0];

    const subjectsResult = await db.query(
      "SELECT * FROM subject WHERE courcecode = $1 AND semoryear = $2",
      [courcecode, semoryear]
    );

    res.json(subjectsResult.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching subjects" });
  }
};

// ============================
// Update Student Profile
// ============================

exports.updateStudentProfile = async (req, res) => {
  try {
    const email = req.user.email;

    const {
      emailid,
      contactnumber,
      state,
      city,
      password
    } = req.body;

    const studentResult = await db.query(
      `SELECT rollnumber, profilepic, emailid,
              contactnumber, state, city, password
       FROM students
       WHERE emailid = $1`,
      [email]
    );

    if (!studentResult.rows.length) {
      return res.status(404).json({ message: "Student not found" });
    }

    const current = studentResult.rows[0];

    let hashedPassword = null;

    if (typeof password === "string" && password.length > 0) {
      const validation = await validateNewPassword(password, {
        storedPasswordHash: current.password
      });

      if (!validation.valid) {
        return res.status(400).json({
          message: validation.message
        });
      }

      hashedPassword = await bcrypt.hash(password, 10);
    }

    const profilepic = req.file
      ? await uploadProfileImage(
          STUDENT_IMAGE_BUCKET,
          current.rollnumber,
          req.file
        )
      : current.profilepic;

    const nextEmail = emailid || current.emailid;
    const nextContact = contactnumber ?? current.contactnumber;
    const nextState = state ?? current.state;
    const nextCity = city ?? current.city;

    try {
      if (hashedPassword) {
        await db.query(
          `UPDATE students
           SET emailid = $1,
               contactnumber = $2,
               state = $3,
               city = $4,
               profilepic = $5,
               password = $6,
               password_changed_at = NOW()
           WHERE emailid = $7`,
          [
            nextEmail,
            nextContact,
            nextState,
            nextCity,
            profilepic,
            hashedPassword,
            email
          ]
        );
      } else {
        await db.query(
          `UPDATE students
           SET emailid = $1,
               contactnumber = $2,
               state = $3,
               city = $4,
               profilepic = $5
           WHERE emailid = $6`,
          [
            nextEmail,
            nextContact,
            nextState,
            nextCity,
            profilepic,
            email
          ]
        );
      }
    } catch (error) {
      if (req.file && current.profilepic !== profilepic) {
        try {
          await removeProfileImage(
            STUDENT_IMAGE_BUCKET,
            profilepic
          );
        } catch (cleanupError) {
          console.error(
            "Student profile image cleanup after failed update also failed:",
            cleanupError
          );
        }
      }

      throw error;
    }

    if (req.file && current.profilepic !== profilepic) {
      await removeProfileImage(
        STUDENT_IMAGE_BUCKET,
        current.profilepic
      );
    }

    res.json({
      message: "Profile updated successfully"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Update failed" });
  }
};

// ============================
// Admin: Get All Students
// ============================

exports.getAllStudents = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM students ORDER BY sr_no DESC`
    );

    const updatedStudents = result.rows.map((student) => ({
      ...student,
      profilepic: getProfileImageUrl(
        STUDENT_IMAGE_BUCKET,
        student.profilepic
      )
    }));

    res.json(updatedStudents);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error fetching students"
    });
  }
};

// ============================
// Admin: Create Student
// ============================

exports.createStudent = async (req, res) => {
  try {
    const {
      fullname,
      rollnumber,
      emailid,
      contactnumber,
      dateofbirth,
      gender,
      state,
      city,
      fathername,
      fatheroccupation,
      mothername,
      motheroccupation,
      Courcecode,
      semoryear,
      optionalsubject,
      admissiondate,
      password
    } = req.body;

    if (
      !fullname ||
      !rollnumber ||
      !emailid ||
      !contactnumber ||
      !dateofbirth ||
      !gender ||
      !Courcecode ||
      !semoryear
    ) {
      return res.status(400).json({
        message: "Required fields missing"
      });
    }

    const nameParts = fullname.trim().split(" ");
    const firstname = nameParts[0];
    const lastname = nameParts.slice(1).join(" ") || "";

    // Check duplicate email
    const existingResult = await db.query(
      `SELECT * FROM students WHERE emailid = $1`,
      [emailid]
    );

    if (existingResult.rows.length > 0) {
      return res.status(400).json({
        message: "Email already exists"
      });
    }

    const finalPassword = password || dateofbirth;
    const hashedPassword = await bcrypt.hash(finalPassword, 10);

    const profilepic = req.file
      ? await uploadProfileImage(
          STUDENT_IMAGE_BUCKET,
          rollnumber,
          req.file
        )
      : null;

    try {
      await db.query(
        `INSERT INTO students
         (Courcecode, semoryear, rollnumber, optionalsubject,
          firstname, lastname, emailid, contactnumber,
          dateofbirth, gender, state, city,
          fathername, fatheroccupation, mothername,
          motheroccupation, profilepic, password,
          activestatus, admissiondate)
         VALUES
         ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
        [
          Courcecode,
          semoryear,
          rollnumber,
          optionalsubject || null,
          firstname,
          lastname,
          emailid,
          contactnumber,
          dateofbirth,
          gender,
          state,
          city,
          fathername || null,
          fatheroccupation || null,
          mothername || null,
          motheroccupation || null,
          profilepic,
          hashedPassword,
          0,
          admissiondate || null
        ]
      );

    } catch (error) {
      if (profilepic) {
        try {
          await removeProfileImage(
            STUDENT_IMAGE_BUCKET,
            profilepic
          );
        } catch (cleanupError) {
          console.error(
            "Student profile image cleanup after failed creation also failed:",
            cleanupError
          );
        }
      }

      throw error;
    }

    res.json({
      message: "Student created successfully"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error creating student"
    });
  }
};
// ============================
// Admin: Update Student
// ============================

exports.updateStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      fullname,
      rollnumber,
      emailid,
      contactnumber,
      dateofbirth,
      gender,
      state,
      city,
      fathername,
      fatheroccupation,
      mothername,
      motheroccupation,
      Courcecode,
      semoryear,
      optionalsubject,
      admissiondate,
      password,
      activestatus
    } = req.body;

    const existingResult = await db.query(
      "SELECT profilepic FROM students WHERE sr_no = $1",
      [id]
    );

    if (!existingResult.rows.length) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    const currentProfilepic = existingResult.rows[0].profilepic;

    const newProfilepic = req.file
      ? await uploadProfileImage(
          STUDENT_IMAGE_BUCKET,
          rollnumber,
          req.file
        )
      : null;

    const nameParts = fullname.trim().split(" ");
    const firstname = nameParts[0];
    const lastname = nameParts.slice(1).join(" ") || "";

    let updateQuery = `
      UPDATE students SET
        Courcecode = $1,
        semoryear = $2,
        rollnumber = $3,
        optionalsubject = $4,
        firstname = $5,
        lastname = $6,
        emailid = $7,
        contactnumber = $8,
        dateofbirth = $9,
        gender = $10,
        state = $11,
        city = $12,
        fathername = $13,
        fatheroccupation = $14,
        mothername = $15,
        motheroccupation = $16,
        admissiondate = $17,
        activestatus = $18
    `;

    const values = [
      Courcecode,
      semoryear,
      rollnumber,
      optionalsubject || null,
      firstname,
      lastname,
      emailid,
      contactnumber,
      dateofbirth,
      gender,
      state,
      city,
      fathername || null,
      fatheroccupation || null,
      mothername || null,
      motheroccupation || null,
      admissiondate || null,
      activestatus
    ];

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);

      values.push(hashedPassword);

      updateQuery += `, password = $${values.length}, password_changed_at = NULL`;
    }

    if (req.file) {
      values.push(newProfilepic);

      updateQuery += `, profilepic = $${values.length}`;
    }

    values.push(id);

    updateQuery += ` WHERE sr_no = $${values.length}`;

    try {
      await db.query(updateQuery, values);

    } catch (error) {
      if (req.file && currentProfilepic !== newProfilepic) {
        try {
          await removeProfileImage(
            STUDENT_IMAGE_BUCKET,
            newProfilepic
          );
        } catch (cleanupError) {
          console.error(
            "Student profile image cleanup after failed update also failed:",
            cleanupError
          );
        }
      }

      throw error;
    }

    if (req.file && currentProfilepic !== newProfilepic) {
      await removeProfileImage(
        STUDENT_IMAGE_BUCKET,
        currentProfilepic
      );
    }

    res.json({
      message: "Student updated successfully"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error updating student"
    });
  }
};

// ============================
// Admin: Delete Student
// ============================

exports.deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      "SELECT profilepic FROM students WHERE sr_no = $1",
      [id]
    );

    const rows = result.rows;

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    const profilepic = rows[0].profilepic;

    await db.query(
      "DELETE FROM students WHERE sr_no = $1",
      [id]
    );

    await removeProfileImage(
      STUDENT_IMAGE_BUCKET,
      profilepic
    );

    res.json({
      message: "Student deleted successfully"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error deleting student"
    });
  }
};

// ============================
// Download Student Template
// ============================

exports.downloadStudentTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet("Students");

    const headers = [
      "fullname",
      "rollnumber",
      "emailid",
      "contactnumber",
      "dateofbirth",
      "gender",
      "state",
      "city",
      "fathername",
      "fatheroccupation",
      "mothername",
      "motheroccupation",
      "Courcecode",
      "semoryear",
      "optionalsubject",
      "admissiondate"
    ];

    sheet.addRow(headers);

    sheet.columns.forEach(col => {
      col.width = 22;
    });

    sheet.getRow(1).font = {
      bold: true
    };

    sheet.addRow([
      "Rahul Kumar",
      "23011001",
      "rahul@example.com",
      "9876543210",
      "2003-01-01",
      "Male",
      "Odisha",
      "Bhubaneswar",
      "",
      "",
      "",
      "",
      "BCA",
      1,
      "",
      ""
    ]);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=Student_Import_Template.xlsx"
    );

    await workbook.xlsx.write(res);

    res.end();

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error generating template"
    });
  }
};
// ============================
// Import Students From Excel
// ============================

exports.importStudentsFromExcel = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "No file uploaded"
    });
  }

  let totalRows = 0;
  let inserted = 0;
  let duplicates = 0;
  let invalidRows = 0;

  const rowErrors = [];

  // Convert Excel dates into YYYY-MM-DD format
  const toSqlDate = (value) => {
    if (value === null || value === undefined || value === "") {
      return null;
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value.toISOString().slice(0, 10);
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      const parsed = XLSX.SSF.parse_date_code(value);

      if (parsed) {
        const month = String(parsed.m).padStart(2, "0");
        const day = String(parsed.d).padStart(2, "0");

        return `${parsed.y}-${month}-${day}`;
      }
    }

    const raw = String(value).trim();

    if (!raw) return null;

    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(raw)) {
      const [year, month, day] = raw.split("-").map(Number);

      const d = new Date(Date.UTC(year, month - 1, day));

      if (
        d.getUTCFullYear() === year &&
        d.getUTCMonth() === month - 1 &&
        d.getUTCDate() === day
      ) {
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }

      return null;
    }

    const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

    if (match) {
      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);

      const d = new Date(Date.UTC(year, month - 1, day));

      if (
        d.getUTCFullYear() === year &&
        d.getUTCMonth() === month - 1 &&
        d.getUTCDate() === day
      ) {
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }

      return null;
    }

    return null;
  };

  // Normalize Excel headers
  const normalizeHeader = (header) =>
    String(header || "")
      .trim()
      .toLowerCase()
      .replace(/[\s_-]/g, "");

  try {
    const workbook = XLSX.read(req.file.buffer, {
      type: "buffer",
      cellDates: true
    });

    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return res.status(400).json({
        message: "Excel file has no worksheet"
      });
    }

    const sheet = workbook.Sheets[firstSheetName];

    const rawData = XLSX.utils.sheet_to_json(sheet, {
      defval: "",
      raw: true
    });

    totalRows = rawData.length;

    if (totalRows === 0) {
      return res.status(400).json({
        message: "Excel worksheet contains no student records"
      });
    }

    for (let i = 0; i < rawData.length; i++) {
      const sourceRow = rawData[i];
      const rowNumber = i + 2;

      const row = {};

      // Normalize all Excel headers
      for (const [key, value] of Object.entries(sourceRow)) {
        row[normalizeHeader(key)] = value;
      }

      // Extract student data
      const fullname = String(row.fullname || "").trim();
      const rollnumber = String(row.rollnumber ?? "").trim();
      const emailid = String(row.emailid || "").trim().toLowerCase();
      const contactnumber = String(row.contactnumber ?? "").trim();

      const dateofbirth = toSqlDate(row.dateofbirth);

      const gender = String(row.gender || "").trim();
      const state = String(row.state || "").trim();
      const city = String(row.city || "").trim();

      const fathername = String(row.fathername || "").trim();
      const fatheroccupation = String(row.fatheroccupation || "").trim();

      const mothername = String(row.mothername || "").trim();
      const motheroccupation = String(row.motheroccupation || "").trim();

      const Courcecode = String(row.courcecode || "").trim();
      const semoryear = String(row.semoryear ?? "").trim();

      const optionalsubject = String(row.optionalsubject || "").trim();

      const admissiondate = toSqlDate(row.admissiondate);

      // Required field validation
      const missing = [];

      if (!fullname) missing.push("fullname");
      if (!rollnumber) missing.push("rollnumber");
      if (!emailid) missing.push("emailid");
      if (!Courcecode) missing.push("Courcecode");
      if (!semoryear) missing.push("semoryear");
      if (!dateofbirth) missing.push("valid dateofbirth");

      if (missing.length) {
        invalidRows++;

        rowErrors.push({
          row: rowNumber,
          rollnumber: rollnumber || null,
          reason: `Missing or invalid required field(s): ${missing.join(", ")}`
        });

        continue;
      }

      // Email validation
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailid)) {
        invalidRows++;

        rowErrors.push({
          row: rowNumber,
          rollnumber,
          reason: "Invalid emailid format"
        });

        continue;
      }

      try {
        const nameParts = fullname.split(/\s+/);

        const firstname = nameParts[0];
        const lastname = nameParts.slice(1).join(" ") || "";

        // Default password = Date of Birth
        const hashedPassword = await bcrypt.hash(dateofbirth, 10);

        await db.query(
          `INSERT INTO students
           (Courcecode, semoryear, rollnumber, optionalsubject,
            firstname, lastname, emailid, contactnumber,
            dateofbirth, gender, state, city,
            fathername, fatheroccupation,
            mothername, motheroccupation,
            password, activestatus, admissiondate)
           VALUES
           ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
          [
            Courcecode,
            semoryear,
            rollnumber,
            optionalsubject || null,
            firstname,
            lastname,
            emailid,
            contactnumber || null,
            dateofbirth,
            gender || null,
            state || null,
            city || null,
            fathername || null,
            fatheroccupation || null,
            mothername || null,
            motheroccupation || null,
            hashedPassword,
            1,
            admissiondate
          ]
        );

        inserted++;

      } catch (error) {

        // Log database errors
        console.error("IMPORT ERROR:", {
          excelRow: rowNumber,
          rollnumber: rollnumber,
          errorCode: error.code,
          errorMessage: error.message,
          detail: error.detail,
          constraint: error.constraint
        });

        // Duplicate record detection
        if (error.code === "23505") {
          duplicates++;

          rowErrors.push({
            row: rowNumber,
            rollnumber,
            reason: error.detail || "Duplicate roll number or email"
          });

        } else {
          invalidRows++;

          rowErrors.push({
            row: rowNumber,
            rollnumber,
            reason: error.message || "Database insert failed"
          });
        }
      }
    }

    // Final import response
    return res.json({
      totalRows,
      inserted,
      duplicates,
      invalidRows,
      rowErrors
    });

  } catch (error) {
    console.error("Student Excel import failed:", error);

    return res.status(500).json({
      message: "Import failed",
      error: error.message
    });
  }
};