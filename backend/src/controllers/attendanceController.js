const db = require("../config/db");
const ExcelJS = require("exceljs");
const XLSX = require("xlsx");
const {
    STUDENT_IMAGE_BUCKET,
    getProfileImageUrl
} = require("../services/profileImageStorage");

const VALID_ATTENDANCE_STATUSES = new Set(["P", "A", "L", "O"]);

const getTodayDate = () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

const getUserRole = (req) => {
    return String(
        req.user?.role ||
        req.user?.usertype ||
        req.user?.userType ||
        req.user?.type ||
        ""
    ).toLowerCase();
};

const getUserEmail = (req) => {
    return String(req.user?.emailid || req.user?.email || "").trim();
};

const normalizeAttendanceStatus = (value) => {
    return String(value ?? "").trim().toUpperCase();
};

const isValidAttendanceStatus = (value) => {
    return VALID_ATTENDANCE_STATUSES.has(normalizeAttendanceStatus(value));
};

const getLegacyPresentValue = (status) => {
    const normalized = normalizeAttendanceStatus(status);
    return normalized === "P" || normalized === "L" || normalized === "O" ? 1 : 0;
};

const normalizeDateInput = (rawDate) => {
    if (rawDate === undefined || rawDate === null) return null;
    const candidate = String(rawDate).trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return null;
    const [y, m, d] = candidate.split("-").map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d));
    if (
        parsed.getUTCFullYear() !== y ||
        parsed.getUTCMonth() + 1 !== m ||
        parsed.getUTCDate() !== d
    ) {
        return null;
    }
    return candidate;
};

const parseSemOrYear = (value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
        return null;
    }
    const num = Number(value);
    return Number.isInteger(num) && num > 0 ? num : null;
};

const validateAttendanceRecords = (records) => {
    if (!Array.isArray(records) || records.length === 0) {
        return { valid: false, message: "Attendance records must be a non-empty array" };
    }

    const seenStudentIds = new Set();
    const normalizedRecords = [];

    for (let i = 0; i < records.length; i++) {
        const record = records[i];
        if (!record || typeof record !== "object") {
            return { valid: false, message: `Invalid record at index ${i}` };
        }

        const studentId = Number(record.student_id);
        if (!Number.isInteger(studentId) || studentId <= 0) {
            return { valid: false, message: `Invalid student_id at index ${i}` };
        }

        if (seenStudentIds.has(studentId)) {
            return { valid: false, message: `Duplicate student_id ${studentId} in records` };
        }
        seenStudentIds.add(studentId);

        const status = normalizeAttendanceStatus(record.status);
        if (status === "H") {
            return {
                valid: false,
                message: "Holiday (H) is a session-level status and cannot be saved per student"
            };
        }
        if (!isValidAttendanceStatus(status)) {
            return {
                valid: false,
                message: `Invalid attendance status for student ${studentId}. Allowed: P, A, L, O`
            };
        }

        normalizedRecords.push({
            student_id: studentId,
            status,
            present: getLegacyPresentValue(status)
        });
    }

    return { valid: true, records: normalizedRecords };
};

const verifySubjectExists = async (client, subjectcode, courcecode, semoryear) => {
    const result = await client.query(
        `SELECT subjectcode
         FROM subject
         WHERE subjectcode = $1
           AND courcecode = $2
           AND semoryear = $3
         LIMIT 1`,
        [subjectcode, courcecode, semoryear]
    );
    return result.rowCount > 0;
};

const verifyFacultySubjectAssignment = async (client, email, subjectcode, courcecode, semoryear) => {
    if (!email) return false;
    const result = await client.query(
        `SELECT 1
         FROM faculties f
         INNER JOIN faculty_subject_assignments a
             ON a.faculty_sr_no = f.sr_no
         WHERE LOWER(f.emailid) = LOWER($1)
           AND a.subjectcode = $2
           AND a.courcecode = $3
           AND a.semoryear = $4
         LIMIT 1`,
        [email, subjectcode, courcecode, semoryear]
    );
    return result.rowCount > 0;
};

const verifyFacultyCourseSemAssignment = async (client, email, courcecode, semoryear) => {
    if (!email) return false;
    const result = await client.query(
        `SELECT 1
         FROM faculties f
         INNER JOIN faculty_subject_assignments a
             ON a.faculty_sr_no = f.sr_no
         WHERE LOWER(f.emailid) = LOWER($1)
           AND a.courcecode = $2
           AND a.semoryear = $3
         LIMIT 1`,
        [email, courcecode, semoryear]
    );
    return result.rowCount > 0;
};

const authorizeAttendanceScope = async (
    req,
    res,
    { subjectcode, courcecode, semoryear, date = null, requireTodayForFaculty = false }
) => {
    const userRole = getUserRole(req);
    if (userRole !== "admin" && userRole !== "faculty") {
        res.status(403).json({ message: "Forbidden: Admin or Faculty access required" });
        return false;
    }

    const subjectOk = await verifySubjectExists(db, subjectcode, courcecode, semoryear);
    if (!subjectOk) {
        res.status(400).json({ message: "Subject does not belong to the selected course and semester" });
        return false;
    }

    if (userRole === "faculty") {
        if (requireTodayForFaculty && date !== getTodayDate()) {
            res.status(403).json({
                message: "Faculty can modify attendance only for today's date"
            });
            return false;
        }

        const email = getUserEmail(req);
        const assigned = await verifyFacultySubjectAssignment(
            db,
            email,
            subjectcode,
            courcecode,
            semoryear
        );
        if (!assigned) {
            res.status(403).json({
                message: "Forbidden: You are not assigned to this subject"
            });
            return false;
        }
    }

    return true;
};

/* ============================================================
   GET STUDENTS FOR ATTENDANCE
============================================================ */

exports.getStudents = async (req, res) => {
    const course = String(req.query.course || "").trim();
    const semNum = parseSemOrYear(req.query.sem);

    if (!course || !semNum) {
        return res.status(400).json({ message: "Valid course and semester required" });
    }

    const userRole = getUserRole(req);
    if (userRole !== "admin" && userRole !== "faculty") {
        return res.status(403).json({ message: "Forbidden: Admin or Faculty access required" });
    }

    try {
        if (userRole === "faculty") {
            const assigned = await verifyFacultyCourseSemAssignment(
                db,
                getUserEmail(req),
                course,
                semNum
            );
            if (!assigned) {
                return res.status(403).json({
                    message: "Forbidden: You are not assigned to this course and semester"
                });
            }
        }

        const result = await db.query(
            `SELECT sr_no, rollnumber, firstname, lastname, profilepic
             FROM students
             WHERE courcecode = $1 AND semoryear = $2
             ORDER BY rollnumber`,
            [course, semNum]
        );

        const formatted = result.rows.map(student => ({
            student_id: student.sr_no,
            rollnumber: student.rollnumber,
            firstname: student.firstname,
            lastname: student.lastname,
            profilepic: getProfileImageUrl(STUDENT_IMAGE_BUCKET, student.profilepic) || "default.png"
        }));

        res.json(formatted);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch students" });
    }
};

/* ============================================================
   GET ATTENDANCE BY DATE
============================================================ */

exports.getAttendanceByDate = async (req, res) => {
    const subjectcode = String(req.query.subjectcode || "").trim();
    const courcecode = String(req.query.courcecode || "").trim();
    const semNum = parseSemOrYear(req.query.semoryear);
    const date = normalizeDateInput(req.query.date);

    if (!subjectcode || !date || !courcecode || !semNum) {
        return res.status(400).json({ message: "Missing or invalid required filters" });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode,
            courcecode,
            semoryear: semNum
        });
        if (!authorized) return;

        const sessionResult = await db.query(
            `SELECT id, is_holiday
             FROM attendance_sessions
             WHERE subjectcode = $1
               AND attendance_date = $2
               AND courcecode = $3
               AND semoryear = $4
             LIMIT 1`,
            [subjectcode, date, courcecode, semNum]
        );

        const session = sessionResult.rows[0] || null;
        if (session?.is_holiday) {
            return res.json({
                is_holiday: true,
                session_exists: true,
                records: []
            });
        }

        const result = await db.query(
            `SELECT
                s.sr_no AS student_id,
                COALESCE(a.status, 'A') AS status
             FROM students s
             LEFT JOIN attendance a
                 ON s.sr_no = a.student_id
                AND a.subjectcode = $1
                AND a.attendance_date = $2
                AND a.courcecode = $3
                AND a.semoryear = $4
             WHERE s.courcecode = $3
               AND s.semoryear = $4
             ORDER BY s.rollnumber`,
            [subjectcode, date, courcecode, semNum]
        );

        res.json({
            is_holiday: false,
            session_exists: Boolean(session),
            records: result.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch attendance" });
    }
};

/* ============================================================
   SAVE / UPDATE ATTENDANCE
============================================================ */

exports.saveAttendance = async (req, res) => {
    const subjectcode = String(req.body?.subjectcode || "").trim();
    const courcecode = String(req.body?.courcecode || "").trim();
    const semNum = parseSemOrYear(req.body?.semoryear);
    const date = normalizeDateInput(req.body?.date);
    const records = req.body?.records;

    if (!subjectcode || !date || !courcecode || !semNum) {
        return res.status(400).json({ message: "Missing or invalid required fields" });
    }

    const validation = validateAttendanceRecords(records);
    if (!validation.valid) {
        return res.status(400).json({ message: validation.message });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode,
            courcecode,
            semoryear: semNum,
            date,
            requireTodayForFaculty: true
        });
        if (!authorized) return;

        const normalizedRecords = validation.records;
        const studentIds = normalizedRecords.map(r => r.student_id);

        const validStudentsResult = await db.query(
            `SELECT sr_no
             FROM students
             WHERE courcecode = $1
               AND semoryear = $2
               AND sr_no = ANY($3::int[])`,
            [courcecode, semNum, studentIds]
        );

        if (validStudentsResult.rowCount !== studentIds.length) {
            return res.status(400).json({
                message: "One or more students do not belong to the selected course and semester"
            });
        }

        const client = await db.connect();
        try {
            await client.query("BEGIN");

            const sessionResult = await client.query(
                `SELECT id, is_holiday
                 FROM attendance_sessions
                 WHERE subjectcode = $1
                   AND attendance_date = $2
                   AND courcecode = $3
                   AND semoryear = $4
                 FOR UPDATE`,
                [subjectcode, date, courcecode, semNum]
            );

            if (sessionResult.rows[0]?.is_holiday) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    message: "This session is marked as a Holiday. Remove Holiday before saving attendance."
                });
            }

            await client.query(
                `INSERT INTO attendance_sessions
                    (subjectcode, attendance_date, courcecode, semoryear, is_holiday)
                 VALUES ($1, $2, $3, $4, FALSE)
                 ON CONFLICT (subjectcode, attendance_date, courcecode, semoryear)
                 DO UPDATE SET is_holiday = FALSE`,
                [subjectcode, date, courcecode, semNum]
            );

            const values = normalizedRecords.map(r => [
                r.student_id,
                subjectcode,
                date,
                r.status,
                r.present,
                courcecode,
                semNum
            ]);

            const placeholders = values.map((_, index) => {
                const offset = index * 7;
                return `(
                    $${offset + 1},
                    $${offset + 2},
                    $${offset + 3},
                    $${offset + 4},
                    $${offset + 5},
                    $${offset + 6},
                    $${offset + 7}
                )`;
            }).join(", ");

            await client.query(
                `INSERT INTO attendance
                    (student_id, subjectcode, attendance_date, status, present, courcecode, semoryear)
                 VALUES ${placeholders}
                 ON CONFLICT (student_id, subjectcode, attendance_date, courcecode, semoryear)
                 DO UPDATE SET
                     status = EXCLUDED.status,
                     present = EXCLUDED.present`,
                values.flat()
            );

            await client.query("COMMIT");
            res.json({ message: "Attendance saved successfully" });
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to save attendance" });
    }
};

/* ============================================================
   SET / REMOVE HOLIDAY FOR SESSION
============================================================ */

exports.setAttendanceHoliday = async (req, res) => {
    const subjectcode = String(req.body?.subjectcode || "").trim();
    const courcecode = String(req.body?.courcecode || "").trim();
    const semNum = parseSemOrYear(req.body?.semoryear);
    const date = normalizeDateInput(req.body?.date);
    const isHoliday = req.body?.is_holiday;

    if (!subjectcode || !date || !courcecode || !semNum || typeof isHoliday !== "boolean") {
        return res.status(400).json({
            message: "subjectcode, valid date, courcecode, semoryear, and boolean is_holiday are required"
        });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode,
            courcecode,
            semoryear: semNum,
            date,
            requireTodayForFaculty: true
        });
        if (!authorized) return;

        const client = await db.connect();
        try {
            await client.query("BEGIN");

            const sessionResult = await client.query(
                `INSERT INTO attendance_sessions
                    (subjectcode, attendance_date, courcecode, semoryear, is_holiday)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (subjectcode, attendance_date, courcecode, semoryear)
                 DO UPDATE SET is_holiday = EXCLUDED.is_holiday
                 RETURNING
                    id,
                    subjectcode,
                    TO_CHAR(attendance_date, 'YYYY-MM-DD') AS date,
                    courcecode,
                    semoryear,
                    is_holiday`,
                [subjectcode, date, courcecode, semNum, isHoliday]
            );

            if (isHoliday) {
                await client.query(
                    `DELETE FROM attendance
                     WHERE subjectcode = $1
                       AND attendance_date = $2
                       AND courcecode = $3
                       AND semoryear = $4`,
                    [subjectcode, date, courcecode, semNum]
                );
            }

            await client.query("COMMIT");

            res.json({
                message: isHoliday
                    ? "Session marked as Holiday"
                    : "Holiday removed for session",
                session: sessionResult.rows[0]
            });
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to update holiday status" });
    }
};

/* ============================================================
   GET ATTENDANCE REPORT
============================================================ */

exports.getReport = async (req, res) => {
    const course = String(req.query.course || "").trim();
    const semNum = parseSemOrYear(req.query.sem);
    const subject = String(req.query.subject || "").trim();

    if (!course || !semNum || !subject) {
        return res.status(400).json({ message: "Missing or invalid filters" });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode: subject,
            courcecode: course,
            semoryear: semNum
        });
        if (!authorized) return;

        const result = await db.query(
            `WITH session_totals AS (
                SELECT COUNT(*)::int AS total_classes
                FROM attendance_sessions
                WHERE subjectcode = $1
                  AND courcecode = $2
                  AND semoryear = $3
                  AND is_holiday = FALSE
            ),
            student_attendance_counts AS (
                SELECT
                    a.student_id,
                    COUNT(*) FILTER (WHERE a.status IN ('P', 'L', 'O'))::int AS attended_classes,
                    COUNT(*) FILTER (WHERE a.status = 'P')::int AS present_count,
                    COUNT(*) FILTER (WHERE a.status = 'A')::int AS absent_count,
                    COUNT(*) FILTER (WHERE a.status = 'L')::int AS late_count,
                    COUNT(*) FILTER (WHERE a.status = 'O')::int AS on_duty_count
                FROM attendance a
                INNER JOIN attendance_sessions sess
                    ON sess.subjectcode = a.subjectcode
                   AND sess.attendance_date = a.attendance_date
                   AND sess.courcecode = a.courcecode
                   AND sess.semoryear = a.semoryear
                   AND sess.is_holiday = FALSE
                WHERE a.subjectcode = $1
                  AND a.courcecode = $2
                  AND a.semoryear = $3
                GROUP BY a.student_id
            )
            SELECT
                s.rollnumber,
                CONCAT(s.firstname, ' ', s.lastname) AS name,
                st.total_classes,
                COALESCE(sac.attended_classes, 0) AS attended_classes,
                COALESCE(sac.present_count, 0) AS present_count,
                COALESCE(sac.absent_count, 0) AS absent_count,
                COALESCE(sac.late_count, 0) AS late_count,
                COALESCE(sac.on_duty_count, 0) AS on_duty_count,
                ROUND(
                    COALESCE(
                        (COALESCE(sac.attended_classes, 0)::numeric / NULLIF(st.total_classes, 0)) * 100,
                        0
                    ),
                    2
                ) AS percentage
            FROM students s
            CROSS JOIN session_totals st
            LEFT JOIN student_attendance_counts sac
                ON sac.student_id = s.sr_no
            WHERE s.courcecode = $2
              AND s.semoryear = $3
            ORDER BY s.rollnumber`,
            [subject, course, semNum]
        );

        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to generate report" });
    }
};

/* ============================================================
   GET EXISTING ATTENDANCE DATES
============================================================ */

exports.getAttendanceDates = async (req, res) => {
    const subjectcode = String(req.query.subjectcode || "").trim();
    const courcecode = String(req.query.courcecode || "").trim();
    const semNum = parseSemOrYear(req.query.semoryear);

    if (!subjectcode || !courcecode || !semNum) {
        return res.status(400).json({ message: "Missing or invalid filters" });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode,
            courcecode,
            semoryear: semNum
        });
        if (!authorized) return;

        const result = await db.query(
            `SELECT
                TO_CHAR(attendance_date, 'YYYY-MM-DD') AS date,
                is_holiday
             FROM attendance_sessions
             WHERE subjectcode = $1
               AND courcecode = $2
               AND semoryear = $3
             ORDER BY attendance_date DESC`,
            [subjectcode, courcecode, semNum]
        );

        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch dates" });
    }
};

/* ============================================================
   DELETE ATTENDANCE
============================================================ */

exports.deleteAttendance = async (req, res) => {
    const subjectcode = String(req.body?.subjectcode || "").trim();
    const courcecode = String(req.body?.courcecode || "").trim();
    const semNum = parseSemOrYear(req.body?.semoryear);
    const date = normalizeDateInput(req.body?.date);

    if (!subjectcode || !date || !courcecode || !semNum) {
        return res.status(400).json({ message: "Missing or invalid required filters" });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode,
            courcecode,
            semoryear: semNum,
            date,
            requireTodayForFaculty: true
        });
        if (!authorized) return;

        const client = await db.connect();
        try {
            await client.query("BEGIN");

            await client.query(
                `DELETE FROM attendance
                 WHERE subjectcode = $1
                   AND attendance_date = $2
                   AND courcecode = $3
                   AND semoryear = $4`,
                [subjectcode, date, courcecode, semNum]
            );

            await client.query(
                `DELETE FROM attendance_sessions
                 WHERE subjectcode = $1
                   AND attendance_date = $2
                   AND courcecode = $3
                   AND semoryear = $4`,
                [subjectcode, date, courcecode, semNum]
            );

            await client.query("COMMIT");
            res.json({ message: "Attendance deleted successfully" });
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to delete attendance" });
    }
};

/* ============================================================
   DOWNLOAD ATTENDANCE TEMPLATE
============================================================ */

exports.downloadAttendanceTemplate = async (req, res) => {
    try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Attendance Template");

        worksheet.columns = [
            { header: "rollnumber", key: "rollnumber", width: 18 },
            { header: "status", key: "status", width: 12 }
        ];

        worksheet.addRows([
            { rollnumber: "23011006", status: "P" },
            { rollnumber: "23011007", status: "A" },
            { rollnumber: "23011008", status: "L" },
            { rollnumber: "23011009", status: "O" }
        ]);

        worksheet.getRow(1).font = { bold: true };

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="attendance_template.xlsx"'
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error("Download attendance template error:", err);
        res.status(500).json({ message: "Failed to download template" });
    }
};

/* ============================================================
   IMPORT ATTENDANCE FROM EXCEL
============================================================ */

const normalizeExcelRow = (rawRow) => {
    const normalized = {};
    for (const [key, val] of Object.entries(rawRow || {})) {
        normalized[String(key).trim().toLowerCase()] = val;
    }
    return normalized;
};

exports.importAttendance = async (req, res) => {
    const subjectcode = String(req.body?.subjectcode || "").trim();
    const courcecode = String(req.body?.courcecode || "").trim();
    const semNum = parseSemOrYear(req.body?.semoryear);
    const date = normalizeDateInput(req.body?.date);

    if (!req.file) {
        return res.status(400).json({ message: "Excel file is required" });
    }

    if (!subjectcode || !date || !courcecode || !semNum) {
        return res.status(400).json({ message: "Missing or invalid required fields" });
    }

    try {
        const authorized = await authorizeAttendanceScope(req, res, {
            subjectcode,
            courcecode,
            semoryear: semNum,
            date,
            requireTodayForFaculty: true
        });
        if (!authorized) return;

        const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
            return res.status(400).json({ message: "Excel file has no worksheet" });
        }

        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        if (!rows.length) {
            return res.status(400).json({ message: "Excel file is empty" });
        }

        const studentsResult = await db.query(
            `SELECT sr_no, rollnumber
             FROM students
             WHERE courcecode = $1 AND semoryear = $2`,
            [courcecode, semNum]
        );

        const rollMap = new Map(
            studentsResult.rows.map(student => [
                String(student.rollnumber).trim(),
                student.sr_no
            ])
        );

        const parsedRows = [];
        const errors = [];
        const seenRollNumbers = new Set();

        rows.forEach((rawRow, index) => {
            const excelRowNumber = index + 2;
            const row = normalizeExcelRow(rawRow);

            const rollnumber = String(row.rollnumber ?? "").trim();
            const statusValue = normalizeAttendanceStatus(row.status);
            const presentValue = String(row.present ?? "").trim();
            const absentValue = String(row.absent ?? "").trim();

            if (!rollnumber) {
                errors.push({ row: excelRowNumber, reason: "rollnumber is required" });
                return;
            }

            if (seenRollNumbers.has(rollnumber)) {
                errors.push({
                    row: excelRowNumber,
                    reason: `Duplicate rollnumber ${rollnumber} in file`
                });
                return;
            }
            seenRollNumbers.add(rollnumber);

            if (!rollMap.has(rollnumber)) {
                errors.push({
                    row: excelRowNumber,
                    reason: `Student not found in ${courcecode} (${semNum}) for rollnumber ${rollnumber}`
                });
                return;
            }

            const hasStatus = statusValue !== "";
            const hasPresent = presentValue !== "";
            const hasAbsent = absentValue !== "";

            let canonicalStatus = null;

            if (hasStatus) {
                if (hasPresent || hasAbsent) {
                    errors.push({
                        row: excelRowNumber,
                        reason: "Provide either status or legacy present/absent columns, not both"
                    });
                    return;
                }
                if (statusValue === "H") {
                    errors.push({
                        row: excelRowNumber,
                        reason: "Holiday (H) is a session-level status and cannot be imported per student"
                    });
                    return;
                }
                if (!isValidAttendanceStatus(statusValue)) {
                    errors.push({
                        row: excelRowNumber,
                        reason: "status must be one of P, A, L, O"
                    });
                    return;
                }
                canonicalStatus = statusValue;
            } else {
                if (hasPresent && hasAbsent) {
                    errors.push({
                        row: excelRowNumber,
                        reason: "Both present and absent are filled"
                    });
                    return;
                }
                if (!hasPresent && !hasAbsent) {
                    errors.push({
                        row: excelRowNumber,
                        reason: "status (P/A/L/O) is required"
                    });
                    return;
                }
                if (hasPresent) {
                    if (!["1", "0"].includes(presentValue)) {
                        errors.push({ row: excelRowNumber, reason: "present must be 0 or 1" });
                        return;
                    }
                    canonicalStatus = presentValue === "1" ? "P" : "A";
                } else {
                    if (!["1", "0"].includes(absentValue)) {
                        errors.push({ row: excelRowNumber, reason: "absent must be 0 or 1" });
                        return;
                    }
                    canonicalStatus = absentValue === "1" ? "A" : "P";
                }
            }

            parsedRows.push([
                rollMap.get(rollnumber),
                subjectcode,
                date,
                canonicalStatus,
                getLegacyPresentValue(canonicalStatus),
                courcecode,
                semNum
            ]);
        });

        const invalidRows = errors.length;

        if (invalidRows > 0 || parsedRows.length === 0) {
            return res.status(400).json({
                message: invalidRows > 0
                    ? "Some rows are invalid. Please fix them and import again."
                    : "No valid rows found in file",
                totalRows: rows.length,
                inserted: 0,
                invalidRows,
                errors
            });
        }

        const client = await db.connect();
        try {
            await client.query("BEGIN");

            const existingSessionResult = await client.query(
                `SELECT id, is_holiday
                 FROM attendance_sessions
                 WHERE subjectcode = $1
                   AND attendance_date = $2
                   AND courcecode = $3
                   AND semoryear = $4
                 FOR UPDATE`,
                [subjectcode, date, courcecode, semNum]
            );

            if (existingSessionResult.rows[0]?.is_holiday) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    message: "This session is marked as a Holiday, so import is not allowed."
                });
            }

            const existingAttendanceResult = await client.query(
                `SELECT 1
                 FROM attendance
                 WHERE subjectcode = $1
                   AND attendance_date = $2
                   AND courcecode = $3
                   AND semoryear = $4
                 LIMIT 1`,
                [subjectcode, date, courcecode, semNum]
            );

            if (existingSessionResult.rowCount > 0 || existingAttendanceResult.rowCount > 0) {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    message: "Attendance is already taken for this date, so import is not allowed."
                });
            }

            await client.query(
                `INSERT INTO attendance_sessions
                    (subjectcode, attendance_date, courcecode, semoryear, is_holiday)
                 VALUES ($1, $2, $3, $4, FALSE)`,
                [subjectcode, date, courcecode, semNum]
            );

            const placeholders = parsedRows.map((_, index) => {
                const offset = index * 7;
                return `(
                    $${offset + 1},
                    $${offset + 2},
                    $${offset + 3},
                    $${offset + 4},
                    $${offset + 5},
                    $${offset + 6},
                    $${offset + 7}
                )`;
            }).join(", ");

            await client.query(
                `INSERT INTO attendance
                    (student_id, subjectcode, attendance_date, status, present, courcecode, semoryear)
                 VALUES ${placeholders}`,
                parsedRows.flat()
            );

            await client.query("COMMIT");

            return res.json({
                message: "Attendance imported successfully",
                totalRows: rows.length,
                inserted: parsedRows.length,
                invalidRows: 0,
                errors: []
            });
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error("Import attendance error:", err);
        res.status(500).json({ message: "Failed to import attendance" });
    }
};
