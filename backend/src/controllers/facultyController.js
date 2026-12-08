/*
 * MERGED FACULTY CONTROLLER
 * ------------------------
 * Reconciles facultyController.js and facultyController(1).js.
 * Shared controller endpoints are retained once.
 * The Excel import implementation combines the common insert workflow
 * with the stronger validation, header normalization, date conversion,
 * duplicate reporting, and error details from facultyController.js.
 * The alternate file did not contain any additional unique exported endpoint.
 */

const db = require("../config/db");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");
const ExcelJS = require("exceljs");
const XLSX = require("xlsx");
const {
    FACULTY_IMAGE_BUCKET,
    uploadProfileImage,
    getProfileImageUrl,
    removeProfileImage
} = require("../services/profileImageStorage");

/*
  Faculty Controller
  ------------------
  Handles:
  - Create faculty
  - Get faculties
  - Update faculty
  - Delete faculty
*/

const profileUpload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
        const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error("Only JPG, PNG, and WEBP images are allowed"));
        }
        cb(null, true);
    }
});

exports.upload = profileUpload;


// ============================
// Excel Upload Middleware
// ============================

exports.uploadExcel = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();

        if (ext !== ".xlsx" && ext !== ".xls") {
            return cb(new Error("Only Excel files allowed"));
        }

        cb(null, true);
    }
});


// ============================
// Create Faculty
// ============================

exports.createFaculty = async (req, res) => {
    const {
        facultyid,
        facultyname,
        state,
        city,
        emailid,
        contactnumber,
        qualification,
        experience,
        birthdate,
        gender,
        courcecode,
        semoryear,
        subject,
        position,
        joineddate,
        password
    } = req.body;

    // ============================
    // Mandatory Field Validation
    // ============================

    if (
        !facultyid ||
        !facultyname ||
        !state ||
        !city ||
        !emailid ||
        !contactnumber ||
        !qualification ||
        !experience ||
        !birthdate ||
        !gender
    ) {
        return res.status(400).json({
            message: "All required fields must be filled"
        });
    }

    try {
        // ============================
        // Default Password = DOB (if not provided)
        // ============================

        const finalPassword = password && password.trim() !== ""
            ? password
            : birthdate;

        const hashedPassword = await bcrypt.hash(finalPassword, 10);

        // ============================
        // Default Profile Pic
        // ============================

        const profilepic = req.file
            ? await uploadProfileImage(FACULTY_IMAGE_BUCKET, facultyid, req.file)
            : null;

        // ============================
        // Optional Defaults
        // ============================

        const finalCourse = courcecode || "NOT ASSIGNED";
        const finalSem = semoryear || 0;
        const finalSubject = subject || "NOT ASSIGNED";
        const finalPosition = position || "NOT ASSIGNED";
        const finalJoinedDate = joineddate || new Date().toISOString();
        const activestatus = 0;

        try {
            await db.query(
            `INSERT INTO faculties
             (facultyid, facultyname, state, city, emailid, contactnumber,
              qualification, experience, birthdate, gender, profilepic,
              courcecode, semoryear, subject, position,
              joineddate, password, activestatus)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9,
                     $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
            [
                facultyid,
                facultyname.trim(),
                state.trim(),
                city.trim(),
                emailid.trim(),
                contactnumber.trim(),
                qualification.trim(),
                experience.trim(),
                birthdate,
                gender,
                profilepic,
                finalCourse,
                finalSem,
                finalSubject,
                finalPosition,
                finalJoinedDate,
                hashedPassword,
                activestatus
            ]
            );
        } catch (error) {
            if (profilepic) {
                try {
                    await removeProfileImage(FACULTY_IMAGE_BUCKET, profilepic);
                } catch (cleanupError) {
                    console.error("Faculty profile image cleanup after failed creation also failed:", cleanupError);
                }
            }
            throw error;
        }

        res.status(201).json({
            message: "Faculty created successfully"
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(400).json({
                message: "Email or Faculty ID already exists"
            });
        }

        console.error(error);

        res.status(500).json({
            message: "Error creating faculty"
        });
    }
};


// ============================
// Get All Faculties (WITH JOIN)
// ============================

exports.getFaculties = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT
                f.sr_no,
                f.facultyid,
                f.facultyname,
                f.state,
                f.city,
                f.emailid,
                f.contactnumber,
                f.qualification,
                f.experience,
                TO_CHAR(f.birthdate, 'YYYY-MM-DD') AS birthdate,
                f.gender,
                f.courcecode,
                COALESCE(c.course_name, NULL) AS course_name,
                f.semoryear,
                f.subject,
                COALESCE(s.subjectname, NULL) AS subject_name,
                COALESCE((
                    SELECT json_agg(
                        json_build_object(
                            'subjectcode', a.subjectcode,
                            'subjectname', assigned_subject.subjectname,
                            'courcecode', a.courcecode,
                            'course_name', assigned_course.course_name,
                            'semoryear', a.semoryear
                        )
                        ORDER BY a.courcecode, a.semoryear, a.subjectcode
                    )
                    FROM faculty_subject_assignments a
                    LEFT JOIN subject assigned_subject
                        ON assigned_subject.subjectcode = a.subjectcode
                    LEFT JOIN courses assigned_course
                        ON assigned_course.course_code = a.courcecode
                    WHERE a.faculty_sr_no = f.sr_no
                ), '[]'::json) AS assignments,
                f.position,
                TO_CHAR(f.joineddate, 'YYYY-MM-DD') AS joineddate,
                f.activestatus,
                f.profilepic
            FROM faculties f
                     LEFT JOIN courses c
                               ON f.courcecode = c.course_code
                     LEFT JOIN subject s
                               ON f.subject = s.subjectcode
            ORDER BY f.sr_no DESC
        `);

        res.json(result.rows.map(faculty => ({
            ...faculty,
            profilepic: getProfileImageUrl(FACULTY_IMAGE_BUCKET, faculty.profilepic)
        })));

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error fetching faculties"
        });
    }
};


// ============================
// Update Faculty
// ============================

exports.updateFaculty = async (req, res) => {
    const { id } = req.params;

    const {
        facultyid,
        facultyname,
        state,
        city,
        emailid,
        contactnumber,
        qualification,
        experience,
        birthdate,
        gender,
        courcecode,
        semoryear,
        subject,
        position,
        joineddate,
        password
    } = req.body;

    if (
        !facultyid ||
        !facultyname ||
        !state ||
        !city ||
        !emailid ||
        !contactnumber ||
        !qualification ||
        !experience ||
        !birthdate ||
        !gender
    ) {
        return res.status(400).json({
            message: "All required fields must be filled"
        });
    }

    try {
        // Get existing faculty

        const rowsResult = await db.query(
            "SELECT facultyid, profilepic FROM faculties WHERE sr_no = $1",
            [id]
        );

        const rows = rowsResult.rows;

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        let finalProfilePic = rows[0].profilepic;

        if (req.file) {
            finalProfilePic = await uploadProfileImage(FACULTY_IMAGE_BUCKET, facultyid, req.file);
        }

        let query = `
            UPDATE faculties SET
                                 facultyid = $1,
                                 facultyname = $2,
                                 state = $3,
                                 city = $4,
                                 emailid = $5,
                                 contactnumber = $6,
                                 qualification = $7,
                                 experience = $8,
                                 birthdate = $9,
                                 gender = $10,
                                 courcecode = COALESCE($11, courcecode),
                                 semoryear = COALESCE($12, semoryear),
                                 subject = COALESCE($13, subject),
                                 position = $14,
                                 joineddate = $15,
                                 profilepic = $16
        `;

        const values = [
            facultyid,
            facultyname.trim(),
            state.trim(),
            city.trim(),
            emailid.trim(),
            contactnumber.trim(),
            qualification.trim(),
            experience.trim(),
            birthdate,
            gender,
            courcecode ?? null,
            semoryear ?? null,
            subject ?? null,
            position || "NOT ASSIGNED",
            joineddate || null,
            finalProfilePic
        ];

        if (password && password.trim() !== "") {
            const hashedPassword = await bcrypt.hash(password, 10);

            query += `, password = $${values.length + 1}`;
            values.push(hashedPassword);
        }

        query += ` WHERE sr_no = $${values.length + 1}`;
        values.push(id);

        try {
            await db.query(query, values);
        } catch (error) {
            if (req.file && rows[0].profilepic !== finalProfilePic) {
                try {
                    await removeProfileImage(FACULTY_IMAGE_BUCKET, finalProfilePic);
                } catch (cleanupError) {
                    console.error("Faculty profile image cleanup after failed update also failed:", cleanupError);
                }
            }
            throw error;
        }

        if (req.file && rows[0].profilepic !== finalProfilePic) {
            await removeProfileImage(FACULTY_IMAGE_BUCKET, rows[0].profilepic);
        }

        res.json({
            message: "Faculty updated successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error updating faculty"
        });
    }
};
// ============================
// Delete Faculty
// ============================

exports.deleteFaculty = async (req, res) => {
    const { id } = req.params;

    try {
        const rowsResult = await db.query(
            "SELECT profilepic FROM faculties WHERE sr_no = $1",
            [id]
        );

        const rows = rowsResult.rows;

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        const profilepic = rows[0].profilepic;

        await db.query(
            "DELETE FROM faculties WHERE sr_no = $1",
            [id]
        );

        await removeProfileImage(FACULTY_IMAGE_BUCKET, profilepic);

        res.json({
            message: "Faculty deleted successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error deleting faculty"
        });
    }
};


exports.downloadFacultyTemplate = async (req, res) => {
    try {
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Faculties");
        const dropdownSheet = workbook.addWorksheet("DropdownData");

        // Fetch Courses (Departments)
        const coursesResult = await db.query(
            "SELECT course_code, course_name FROM courses"
        );

        const courses = coursesResult.rows;

        // Dropdown Static Values
        const genders = ["Male", "Female", "Other"];

        const positions = [
            "Professor",
            "Assistant Professor",
            "Lecturer",
            "HOD",
            "NOT ASSIGNED"
        ];

        // Add Dropdown Data
        dropdownSheet.getColumn(1).values = ["Gender", ...genders];

        dropdownSheet.getColumn(2).values = [
            "Department",
            ...courses.map(c => c.course_code)
        ];

        dropdownSheet.getColumn(3).values = [
            "Position",
            ...positions
        ];

        dropdownSheet.state = "hidden";

        // Main Headers
        const headers = [
            "facultyid",
            "facultyname",
            "state",
            "city",
            "emailid",
            "contactnumber",
            "qualification",
            "experience",
            "birthdate",
            "gender",
            "courcecode",
            "position",
            "joineddate"
        ];

        sheet.addRow(headers);

        sheet.columns.forEach(col => {
            col.width = 22;
        });

        // Bold Header
        sheet.getRow(1).font = {
            bold: true
        };

        // Gender Dropdown
        sheet.getColumn("J").eachCell((cell, rowNumber) => {
            if (rowNumber > 1) {
                cell.dataValidation = {
                    type: "list",
                    allowBlank: false,
                    formulae: ["DropdownData!$A$2:$A$4"]
                };
            }
        });

        // Department Dropdown
        const deptLastRow = courses.length + 1;

        sheet.getColumn("K").eachCell((cell, rowNumber) => {
            if (rowNumber > 1) {
                cell.dataValidation = {
                    type: "list",
                    allowBlank: false,
                    formulae: [`DropdownData!$B$2:$B$${deptLastRow}`]
                };
            }
        });

        // Position Dropdown
        sheet.getColumn("L").eachCell((cell, rowNumber) => {
            if (rowNumber > 1) {
                cell.dataValidation = {
                    type: "list",
                    allowBlank: true,
                    formulae: ["DropdownData!$C$2:$C$6"]
                };
            }
        });

        // Add Example Row
        sheet.addRow([
            23011050,
            "John Doe",
            "Odisha",
            "Bhubaneswar",
            "john@example.com",
            "9876543210",
            "MCA",
            "5 Years",
            "2000-02-01",
            "Male",
            courses[0]?.course_code || "",
            "Assistant Professor",
            ""
        ]);

        // Send File
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            "attachment; filename=Faculty_Import_Template.xlsx"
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
// Import Faculties From Excel
// ============================

exports.importFacultiesFromExcel = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
    }

    let totalRows = 0;
    let inserted = 0;
    let duplicates = 0;
    let invalidRows = 0;
    const errors = [];

    const normalizeHeader = (value) =>
        String(value || "").trim().toLowerCase().replace(/[\s_-]/g, "");

    const toSqlDate = (value) => {
        if (value === null || value === undefined || value === "") return null;

        if (value instanceof Date && !Number.isNaN(value.getTime())) {
            return value.toISOString().slice(0, 10);
        }

        if (typeof value === "number" && Number.isFinite(value)) {
            const parsed = XLSX.SSF.parse_date_code(value);
            if (!parsed) return null;

            return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
        }

        const raw = String(value).trim();
        let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

        if (match) {
            const [, y, m, d] = match;
            const date = new Date(Date.UTC(+y, +m - 1, +d));

            if (date.getUTCFullYear() === +y &&
                date.getUTCMonth() === +m - 1 &&
                date.getUTCDate() === +d) {
                return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            }
            return null;
        }

        match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

        if (match) {
            const [, d, m, y] = match;
            const date = new Date(Date.UTC(+y, +m - 1, +d));

            if (date.getUTCFullYear() === +y &&
                date.getUTCMonth() === +m - 1 &&
                date.getUTCDate() === +d) {
                return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            }
        }

        return null;
    };

    try {
        const workbook = XLSX.read(req.file.buffer, {
            type: "buffer",
            cellDates: true
        });

        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
            return res.status(400).json({
                message: "Excel file has no worksheet"
            });
        }

        const sheet = workbook.Sheets[sheetName];

        const data = XLSX.utils.sheet_to_json(sheet, {
            defval: "",
            raw: true
        });

        totalRows = data.length;

        for (let i = 0; i < data.length; i++) {
            const row = {};

            for (const [key, value] of Object.entries(data[i])) {
                row[normalizeHeader(key)] = value;
            }

            const rowNumber = i + 2;

            if (!Object.values(row).some(
                value => String(value ?? "").trim() !== ""
            )) continue;

            const facultyidRaw = String(row.facultyid ?? "").replace(/'/g, "").trim();
            const facultyname = String(row.facultyname ?? "").trim();
            const state = String(row.state ?? "").trim();
            const city = String(row.city ?? "").trim();
            const emailid = String(row.emailid ?? "").trim().toLowerCase();
            const contactnumber = String(row.contactnumber ?? "").trim();
            const qualification = String(row.qualification ?? "").trim();
            const experience = String(row.experience ?? "").trim();
            const birthdate = toSqlDate(row.birthdate);
            const gender = String(row.gender ?? "").trim();

            const courcecode = String(row.courcecode ?? "").trim() || "NOT ASSIGNED";
            const position = String(row.position ?? "").trim() || "NOT ASSIGNED";
            const joineddate = toSqlDate(row.joineddate) || new Date().toISOString().slice(0, 10);

            const missing = [];

            if (!facultyidRaw) missing.push("facultyid");
            if (!facultyname) missing.push("facultyname");
            if (!state) missing.push("state");
            if (!city) missing.push("city");
            if (!emailid) missing.push("emailid");
            if (!contactnumber) missing.push("contactnumber");
            if (!qualification) missing.push("qualification");
            if (!experience) missing.push("experience");
            if (!birthdate) missing.push("valid birthdate");
            if (!gender) missing.push("gender");

            if (missing.length) {
                invalidRows++;
                errors.push({
                    row: rowNumber,
                    facultyid: facultyidRaw || null,
                    reason: `Missing or invalid: ${missing.join(", ")}`
                });
                continue;
            }

            if (!/^\d+$/.test(facultyidRaw) ||
                !Number.isSafeInteger(Number(facultyidRaw))) {
                invalidRows++;
                errors.push({
                    row: rowNumber,
                    facultyid: facultyidRaw,
                    reason: "Faculty ID must be a valid integer"
                });
                continue;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailid)) {
                invalidRows++;
                errors.push({
                    row: rowNumber,
                    facultyid: facultyidRaw,
                    reason: "Invalid email address"
                });
                continue;
            }

            try {
                const hashedPassword = await bcrypt.hash(birthdate, 10);

                await db.query(
                    `INSERT INTO faculties
                    (facultyid, facultyname, state, city, emailid,
                     contactnumber, qualification, experience,
                     birthdate, gender, profilepic, courcecode,
                     semoryear, subject, position,
                     joineddate, password, activestatus)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9,
                            $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
                    [
                        Number(facultyidRaw),
                        facultyname,
                        state,
                        city,
                        emailid,
                        contactnumber,
                        qualification,
                        experience,
                        birthdate,
                        gender,
                        null,
                        courcecode,
                        0,
                        "NOT ASSIGNED",
                        position,
                        joineddate,
                        hashedPassword,
                        0
                    ]
                );

                inserted++;

            } catch (error) {
                console.error(`Faculty import failed at Excel row ${rowNumber}:`, error);

                if (error.code === "23505") {
                    duplicates++;
                    errors.push({
                        row: rowNumber,
                        facultyid: facultyidRaw,
                        reason: error.detail || "Duplicate faculty ID or email"
                    });
                } else {
                    invalidRows++;
                    errors.push({
                        row: rowNumber,
                        facultyid: facultyidRaw,
                        reason: error.message || "Database insert failed"
                    });
                }
            }
        }

        return res.json({
            totalRows,
            inserted,
            duplicates,
            invalidRows,
            errors
        });

    } catch (error) {
        console.error("Faculty Excel import failed:", error);

        return res.status(500).json({
            message: "Import failed",
            error: error.message
        });
    }
};
// ==============================
// GET FACULTY SELF PROFILE
// ==============================

exports.getFacultySelfProfile = async (req, res) => {
    try {
        const user = req.user || {};
        const email = user.emailid || user.email;

        if (!email) {
            return res.status(401).json({
                message: "Token does not contain emailid"
            });
        }

        const result = await db.query(
            `SELECT
                sr_no,
                facultyid,
                facultyname,
                state,
                city,
                emailid,
                contactnumber,
                qualification,
                experience,
                TO_CHAR(birthdate, 'YYYY-MM-DD') AS birthdate,
                gender,
                profilepic,
                courcecode,
                semoryear,
                subject,
                position,
                TO_CHAR(joineddate, 'YYYY-MM-DD') AS joineddate,
                activestatus,
                lastlogin
             FROM faculties
             WHERE emailid = $1
             LIMIT 1`,
            [email]
        );

        const rows = result.rows;

        if (!rows.length) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        return res.json({
            ...rows[0],
            profilepic: getProfileImageUrl(FACULTY_IMAGE_BUCKET, rows[0].profilepic)
        });

    } catch (error) {
        console.error("getFacultySelfProfile error:", error);

        return res.status(500).json({
            message: "Error fetching faculty profile"
        });
    }
};


// alias

exports.getFacultyProfile = exports.getFacultySelfProfile;


// ==============================
// FACULTY DASHBOARD STATS
// ==============================

exports.getFacultyDashboardStats = async (req, res) => {
    try {
        const user = req.user || {};
        const email = user.emailid || user.email;

        if (!email) {
            return res.status(401).json({
                message: "Token does not contain emailid"
            });
        }

        const facultyResult = await db.query(
            `SELECT facultyid
             FROM faculties
             WHERE emailid = $1
             LIMIT 1`,
            [email]
        );

        const rows = facultyResult.rows;

        if (!rows.length) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        const studentResult = await db.query(
            `SELECT COUNT(*) AS total_students
             FROM students`
        );

        const facultyCountResult = await db.query(
            `SELECT COUNT(*) AS total_faculty
             FROM faculties`
        );

        const subjectResult = await db.query(
            `SELECT COUNT(*) AS total_subjects
             FROM subject`
        );

        const studentRow = studentResult.rows[0];
        const facultyRow = facultyCountResult.rows[0];
        const subjectRow = subjectResult.rows[0];

        return res.json({
            total_students: Number(studentRow.total_students || 0),
            total_faculty: Number(facultyRow.total_faculty || 0),
            total_subjects: Number(subjectRow.total_subjects || 0)
        });

    } catch (error) {
        console.error("Faculty dashboard error:", error);

        return res.status(500).json({
            message: "Error fetching faculty dashboard"
        });
    }
};


// ==============================
// UPDATE FACULTY PROFILE
// ==============================

exports.updateFacultyProfile = async (req, res) => {
    try {
        const user = req.user || {};
        const email = user.emailid || user.email;

        if (!email) {
            return res.status(401).json({
                message: "Token does not contain emailid"
            });
        }

        const facultyResult = await db.query(
            `SELECT sr_no, facultyid, profilepic
             FROM faculties
             WHERE emailid = $1
             LIMIT 1`,
            [email]
        );

        const rows = facultyResult.rows;

        if (!rows.length) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        const current = rows[0];

        const allowed = [
            "facultyname",
            "emailid",
            "contactnumber",
            "gender",
            "birthdate",
            "state",
            "city",
            "qualification",
            "experience",
            "position"
        ];

        const sets = [];
        const values = [];
        let uploadedProfilepic = null;

        for (const key of allowed) {
            if (req.body[key] !== undefined) {
                values.push(req.body[key]);
                sets.push(`${key} = $${values.length}`);
            }
        }

        if (
            req.body.password &&
            String(req.body.password).trim() !== ""
        ) {
            const hashedPassword = await bcrypt.hash(
                req.body.password,
                10
            );

            values.push(hashedPassword);
            sets.push(`password = $${values.length}`);
        }

        if (req.file) {
            uploadedProfilepic = await uploadProfileImage(
                FACULTY_IMAGE_BUCKET,
                current.facultyid,
                req.file
            );

            values.push(uploadedProfilepic);
            sets.push(`profilepic = $${values.length}`);
        }

        if (!sets.length) {
            return res.status(400).json({
                message: "Nothing to update"
            });
        }

        values.push(current.sr_no);

        try {
            await db.query(
                `UPDATE faculties
                 SET ${sets.join(", ")}
                 WHERE sr_no = $${values.length}`,
                values
            );
        } catch (error) {
            if (uploadedProfilepic) {
                try {
                    await removeProfileImage(FACULTY_IMAGE_BUCKET, uploadedProfilepic);
                } catch (cleanupError) {
                    console.error("Faculty profile image cleanup after failed update also failed:", cleanupError);
                }
            }
            throw error;
        }

        if (req.file) {
            if (current.profilepic !== uploadedProfilepic) {
                await removeProfileImage(FACULTY_IMAGE_BUCKET, current.profilepic);
            }
        }

        const updatedResult = await db.query(
            `SELECT
                sr_no,
                facultyid,
                facultyname,
                state,
                city,
                emailid,
                contactnumber,
                qualification,
                experience,
                TO_CHAR(birthdate, 'YYYY-MM-DD') AS birthdate,
                gender,
                profilepic,
                courcecode,
                semoryear,
                subject,
                position,
                TO_CHAR(joineddate, 'YYYY-MM-DD') AS joineddate,
                activestatus,
                lastlogin
             FROM faculties
             WHERE sr_no = $1
             LIMIT 1`,
            [current.sr_no]
        );

        return res.json({
            ...updatedResult.rows[0],
            profilepic: getProfileImageUrl(
                FACULTY_IMAGE_BUCKET,
                updatedResult.rows[0].profilepic
            )
        });

    } catch (error) {
        console.error("updateFacultyProfile error:", error);

        return res.status(500).json({
            message: "Error updating faculty profile"
        });
    }
};
// ==============================
// CHANGE PASSWORD
// ==============================

exports.changeFacultyPassword = async (req, res) => {
    try {
        const user = req.user || {};
        const email = user.emailid || user.email;
        const { currentPassword, newPassword } = req.body;

        if (!email) {
            return res.status(401).json({
                message: "Token does not contain emailid"
            });
        }

        if (!currentPassword || !newPassword) {
            return res
                .status(400)
                .json({
                    message: "currentPassword and newPassword are required"
                });
        }

        const result = await db.query(
            `SELECT sr_no, password
             FROM faculties
             WHERE emailid = $1
             LIMIT 1`,
            [email]
        );

        const rows = result.rows;

        if (!rows.length) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        const faculty = rows[0];

        const isMatch = await bcrypt.compare(
            currentPassword,
            faculty.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Current password is incorrect"
            });
        }

        const hashed = await bcrypt.hash(newPassword, 10);

        await db.query(
            "UPDATE faculties SET password = $1 WHERE sr_no = $2",
            [
                hashed,
                faculty.sr_no
            ]
        );

        return res.json({
            message: "Password updated successfully"
        });

    } catch (error) {
        console.error("changeFacultyPassword error:", error);

        return res.status(500).json({
            message: "Error changing password"
        });
    }
};


// ==============================
// CHANGE EMAIL
// ==============================

exports.changeFacultyEmail = async (req, res) => {
    try {
        const jwt = require("jsonwebtoken");
        const user = req.user || {};
        const tokenEmail = user.emailid || user.email;
        const { currentEmail, newEmail } = req.body;

        if (!tokenEmail) {
            return res.status(401).json({
                message: "Token does not contain emailid"
            });
        }

        if (!currentEmail || !newEmail) {
            return res
                .status(400)
                .json({
                    message: "currentEmail and newEmail are required"
                });
        }

        if (currentEmail.trim() !== tokenEmail.trim()) {
            return res
                .status(401)
                .json({
                    message: "Current email does not match your account"
                });
        }

        const facultyResult = await db.query(
            `SELECT sr_no
             FROM faculties
             WHERE emailid = $1
             LIMIT 1`,
            [tokenEmail]
        );

        const rows = facultyResult.rows;

        if (!rows.length) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        const existsResult = await db.query(
            `SELECT sr_no
             FROM faculties
             WHERE emailid = $1
             LIMIT 1`,
            [newEmail]
        );

        const exists = existsResult.rows;

        if (exists.length) {
            return res.status(409).json({
                message: "Email already in use"
            });
        }

        await db.query(
            "UPDATE faculties SET emailid = $1 WHERE sr_no = $2",
            [
                newEmail,
                rows[0].sr_no
            ]
        );

        const token = jwt.sign(
            {
                email: newEmail,
                role: "faculty"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.json({
            message: "Email updated successfully",
            token,
            emailid: newEmail
        });

    } catch (error) {
        console.error("changeFacultyEmail error:", error);

        return res.status(500).json({
            message: "Error changing email"
        });
    }
};


// ============================
// FACULTY SELF PROFILE UPLOAD
// ============================

exports.uploadProfile = profileUpload;
// ==============================
// GET FACULTY ASSIGNED SUBJECTS
// ==============================

exports.getAssignedSubjects = async (req, res) => {
    try {
        const user = req.user || {};
        const email = user.emailid || user.email;

        if (!email) {
            return res.status(401).json({
                message: "Token does not contain emailid"
            });
        }

        const result = await db.query(
            `SELECT
                a.subjectcode,
                s.subjectname,
                s.theorymarks,
                s.practicalmarks,
                a.courcecode,
                a.semoryear
             FROM faculties f
             INNER JOIN faculty_subject_assignments a
                ON a.faculty_sr_no = f.sr_no
             LEFT JOIN subject s
                ON a.subjectcode = s.subjectcode
             WHERE f.emailid = $1
             ORDER BY a.courcecode, a.semoryear, a.subjectcode`,
            [email]
        );

        const rows = result.rows;

        if (!rows.length) {
            return res.json([]);
        }

        return res.json(rows);

    } catch (error) {
        console.error("getAssignedSubjects error:", error);

        return res.status(500).json({
            message: "Error fetching assigned subjects"
        });
    }
};