const jwt = require("jsonwebtoken");
const { checkStudentPasswordGate } = require("../utils/studentPasswordPolicy");

const roleAuth = (allowedRoles = []) => {

    return async (req, res, next) => {

        let decoded = req.user;

        if (!decoded) {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                return res.status(401).json({
                    message: "No token provided"
                });
            }

            const token = authHeader.split(" ")[1];

            try {
                decoded = jwt.verify(
                    token,
                    process.env.JWT_SECRET
                );
            } catch (error) {
                console.error("JWT Error:", error.message);

                return res.status(401).json({
                    message: "Invalid token"
                });
            }

            req.user = decoded;
            req.admin = decoded;
        }

        if (
            allowedRoles.length > 0 &&
            !allowedRoles.includes(decoded.role)
        ) {
            return res.status(403).json({
                message: "Forbidden: You do not have permission"
            });
        }

        if (!req._studentPasswordGateChecked) {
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
            } catch (error) {
                console.error("Student password gate error:", error);
                return res.status(500).json({
                    message: "Authentication check failed"
                });
            }
        }

        next();

    };

};

module.exports = roleAuth;