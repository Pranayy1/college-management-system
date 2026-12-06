const db = require("../config/db");

exports.getStudentAttendance = async (req, res) => {
  try {
    const role = String(req.user?.role || "").toLowerCase();
    if (role !== "student") {
      return res.status(403).json({ message: "Forbidden: Student access required" });
    }

    const email = req.user?.emailid || req.user?.email;
    if (!email) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const studentResult = await db.query(
      "SELECT sr_no, courcecode, semoryear FROM students WHERE LOWER(emailid) = LOWER($1)",
      [email]
    );

    const student = studentResult.rows;

    if (!student.length) {
      return res.status(404).json({ message: "Student not found" });
    }

    const { sr_no, courcecode, semoryear } = student[0];

    const attendanceResult = await db.query(
      `WITH session_counts AS (
          SELECT
              subjectcode,
              COUNT(*) FILTER (WHERE is_holiday = FALSE)::int AS total_classes
          FROM attendance_sessions
          WHERE courcecode = $2
            AND semoryear = $3
          GROUP BY subjectcode
      ),
      student_counts AS (
          SELECT
              a.subjectcode,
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
          WHERE a.student_id = $1
            AND a.courcecode = $2
            AND a.semoryear = $3
          GROUP BY a.subjectcode
      )
      SELECT
          s.subjectcode,
          s.subjectname AS subject,
          COALESCE(sc.total_classes, 0) AS total_classes,
          COALESCE(stc.attended_classes, 0) AS attended_classes,
          COALESCE(stc.present_count, 0) AS present_count,
          COALESCE(stc.absent_count, 0) AS absent_count,
          COALESCE(stc.late_count, 0) AS late_count,
          COALESCE(stc.on_duty_count, 0) AS on_duty_count,
          ROUND(
              COALESCE(
                  (COALESCE(stc.attended_classes, 0)::numeric / NULLIF(COALESCE(sc.total_classes, 0), 0)) * 100,
                  0
              ),
              2
          ) AS percentage
      FROM subject s
      LEFT JOIN session_counts sc
          ON sc.subjectcode = s.subjectcode
      LEFT JOIN student_counts stc
          ON stc.subjectcode = s.subjectcode
      WHERE s.courcecode = $2
        AND s.semoryear = $3
      ORDER BY s.subjectcode`,
      [sr_no, courcecode, semoryear]
    );

    res.json(attendanceResult.rows);
  } catch (error) {
    console.error("ATTENDANCE ERROR:", error);
    res.status(500).json({ message: "Error loading attendance" });
  }
};
