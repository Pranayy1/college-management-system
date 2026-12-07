const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const {
    getStudentPasswordStatus,
    verifyPassword,
    validateNewPassword
} = require("../utils/studentPasswordPolicy");

const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.BASE_URL}/api/auth/google-callback`
);

/*
  Role-Based Login
  Supports bcrypt OR plain text passwords
*/

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        let user = null;
        let role = null;
        let table = null;

        // Check admin
        const { rows: adminRows } = await db.query(
            "SELECT * FROM admin WHERE emailid = $1",
            [email]
        );

        if (adminRows.length > 0) {
            user = adminRows[0];
            role = "admin";
            table = "admin";
        }

        // Check faculties
        if (!user) {
            const { rows: facultyRows } = await db.query(
                "SELECT * FROM faculties WHERE emailid = $1",
                [email]
            );

            if (facultyRows.length > 0) {
                user = facultyRows[0];
                role = "faculty";
                table = "faculties";
            }
        }

        // Check students (Email OR Roll Number)
if (!user) {
    const { rows: studentRows } = await db.query(
        `SELECT * FROM students
         WHERE LOWER(emailid) = LOWER($1)
            OR UPPER(TRIM(rollnumber)) = UPPER(TRIM($1))
         LIMIT 1`,
        [email.trim()]
    );

    if (studentRows.length > 0) {
        user = studentRows[0];
        role = "student";
        table = "students";
    }
}

        // No user found
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        // Check password (bcrypt OR plain text)
        const isMatch = await verifyPassword(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const passwordStatus =
            role === "student"
                ? getStudentPasswordStatus(user)
                : { mustChangePassword: false, reason: null };

        const token = jwt.sign(
            {
                email: user.emailid,
                role,
                authProvider: "password",
                mustChangePassword: passwordStatus.mustChangePassword
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        await db.query(
            `
UPDATE ${table}
SET activestatus = 1,
    lastlogin = $1
WHERE emailid = $2
    `,
            [new Date().toISOString(), user.emailid]
        );

        res.json({
            message: "Login successful",
            token,
            role,
            mustChangePassword: passwordStatus.mustChangePassword,
            passwordChangeReason: passwordStatus.reason
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


/*
  Role-Based Logout
*/

exports.logout = async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({ message: "No token provided" });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const { email, role } = decoded;

        let table = null;

        if (role === "admin") table = "admin";
        if (role === "faculty") table = "faculties";
        if (role === "student") table = "students";

        if (!table) {
            return res.status(400).json({ message: "Invalid role" });
        }

        await db.query(
            `
UPDATE ${table}
SET activestatus = 0
WHERE emailid = $1
    `,
            [email]
        );

        res.json({ message: "Logged out successfully" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Logout failed" });
    }
};

exports.googleLogin = async (req, res) => {
    try {
        const { credential } = req.body;

        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const email = payload.email;

        let user = null;
        let role = null;
        let table = null;

        // Check admin
        const { rows: adminRows } = await db.query(
            "SELECT * FROM admin WHERE emailid = $1",
            [email]
        );

        if (adminRows.length > 0) {
            user = adminRows[0];
            role = "admin";
            table = "admin";
        }

        // Check faculty
        if (!user) {
            const { rows: facultyRows } = await db.query(
                "SELECT * FROM faculties WHERE emailid = $1",
                [email]
            );

            if (facultyRows.length > 0) {
                user = facultyRows[0];
                role = "faculty";
                table = "faculties";
            }
        }

        // Check students
        if (!user) {
            const { rows: studentRows } = await db.query(
                "SELECT * FROM students WHERE emailid = $1",
                [email]
            );

            if (studentRows.length > 0) {
                user = studentRows[0];
                role = "student";
                table = "students";
            }
        }

        if (!user) {
            return res.status(403).json({
                message: "Google account not registered in system"
            });
        }

        const token = jwt.sign(
            {
                email: user.emailid,
                role,
                authProvider: "google",
                mustChangePassword: false
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        await db.query(
            `
UPDATE ${table}
SET activestatus = 1,
    lastlogin = $1
WHERE emailid = $2
    `,
            [new Date().toISOString(), user.emailid]
        );

        res.json({
            message: "Google login successful",
            token,
            role,
            mustChangePassword: false,
            passwordChangeReason: null
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Google login failed" });
    }
};

exports.googleRedirect = (req, res) => {

    const redirectUri = `${process.env.BASE_URL}/api/auth/google-callback`;
    const platform = req.query.platform || "web";
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");

    authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("access_type", "offline");
    authUrl.searchParams.set("prompt", "select_account");

    // optional security parameter
    authUrl.searchParams.set("state", platform);

    console.log("Redirecting to Google OAuth:", authUrl.toString());

    res.redirect(authUrl.toString());
};

exports.googleCallback = async (req, res) => {

    try {

        const { code, state } = req.query;
        const platform = state || "web";

        if (!code) {
            return res.status(400).send("Authorization code missing");
        }

        /* ===== Exchange authorization code for tokens ===== */

        const { tokens } = await client.getToken(code);

        /* ===== Verify Google ID token ===== */

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (!payload.email_verified) {
            return res.status(401).send("Google email not verified");
        }

        const email = payload.email;

        let user = null;
        let role = null;
        let table = null;

        /* ===== Check Admin ===== */

        const { rows: adminRows } = await db.query(
            "SELECT * FROM admin WHERE emailid = $1",
            [email]
        );

        if (adminRows.length > 0) {
            user = adminRows[0];
            role = "admin";
            table = "admin";
        }

        /* ===== Check Faculty ===== */

        if (!user) {

            const { rows: facultyRows } = await db.query(
                "SELECT * FROM faculties WHERE emailid = $1",
                [email]
            );

            if (facultyRows.length > 0) {
                user = facultyRows[0];
                role = "faculty";
                table = "faculties";
            }

        }

        /* ===== Check Student ===== */

        if (!user) {

            const { rows: studentRows } = await db.query(
                "SELECT * FROM students WHERE emailid = $1",
                [email]
            );

            if (studentRows.length > 0) {
                user = studentRows[0];
                role = "student";
                table = "students";
            }

        }

        /* ===== Reject unknown Google users ===== */

        if (!user) {
            return res.status(403).send("Google account not registered in system");
        }

        /* ===== Generate JWT ===== */

        const token = jwt.sign(
            {
                email: user.emailid,
                role,
                authProvider: "google",
                mustChangePassword: false
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        /* ===== Update login status ===== */

        await db.query(
            `
UPDATE ${table}
SET activestatus = 1,
    lastlogin = $1
WHERE emailid = $2
    `,
            [new Date().toISOString(), user.emailid]
        );

        /* ===== Redirect to frontend ===== */

        res.cookie("auth_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        if (platform === "android") {

            return res.redirect(`cms://oauth-success/?token=${token}&role=${role}`);

    }

if (platform === "electron") {
    return res.redirect(`${process.env.FRONTEND_URL}/oauth-success?token=${token}&role=${role}`);
}

return res.redirect(`${process.env.FRONTEND_URL}/oauth-success?token=${token}&role=${role}`);

} catch (error) {

    console.error("Google OAuth Error:", error);
    res.status(500).send("Google login failed");

}

};

/*
  Student-Only: Change Password (First Login / 180-Day Expiry)
*/
exports.changeStudentPassword = async (req, res) => {
    try {
        const role = String(req.user?.role || "").toLowerCase();
        if (role !== "student") {
            return res.status(403).json({
                message: "Forbidden: Password policy applies to student accounts only"
            });
        }

        const { currentPassword, newPassword, confirmPassword } = req.body || {};

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string" ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                message: "Current password, new password, and confirm password are required"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "New password and confirm password do not match"
            });
        }

        const email = req.user?.emailid || req.user?.email;
        if (!email) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { rows } = await db.query(
            "SELECT emailid, password FROM students WHERE LOWER(emailid) = LOWER($1) LIMIT 1",
            [email]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        const student = rows[0];
        const isCurrentValid = await verifyPassword(currentPassword, student.password);
        if (!isCurrentValid) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }

        const validation = await validateNewPassword(newPassword, {
            currentPassword,
            storedPasswordHash: student.password
        });
        if (!validation.valid) {
            return res.status(400).json({ message: validation.message });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.query(
            `UPDATE students
             SET password = $1,
                 password_changed_at = NOW()
             WHERE LOWER(emailid) = LOWER($2)`,
            [hashedPassword, student.emailid]
        );

        const token = jwt.sign(
            {
                email: student.emailid,
                role: "student",
                authProvider: req.user?.authProvider || "password",
                mustChangePassword: false
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.json({
            message: "Password updated successfully",
            token,
            role: "student",
            mustChangePassword: false
        });
    } catch (error) {
        console.error("Change student password error:", error);
        return res.status(500).json({ message: "Failed to update password" });
    }
};

/*
  Student-Only: Check Current Password Policy Status
*/
exports.getStudentPasswordStatus = async (req, res) => {
    try {
        const role = String(req.user?.role || "").toLowerCase();
        if (role !== "student") {
            return res.json({ mustChangePassword: false, reason: null });
        }

        if (req.user?.authProvider === "google") {
            return res.json({ mustChangePassword: false, reason: null });
        }

        const email = req.user?.emailid || req.user?.email;
        if (!email) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { rows } = await db.query(
            "SELECT password_changed_at FROM students WHERE LOWER(emailid) = LOWER($1) LIMIT 1",
            [email]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        return res.json(getStudentPasswordStatus(rows[0]));
    } catch (error) {
        console.error("Get student password status error:", error);
        return res.status(500).json({ message: "Failed to check password status" });
    }
};
