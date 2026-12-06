export function sanitizeMarkValue(value) {
    if (value === "" || value === null || value === undefined) {
        return "";
    }
    const parsed = parseInt(String(value), 10);
    if (Number.isNaN(parsed)) {
        return "";
    }
    return Math.max(0, parsed);
}

export function validateMarksSubmission({
    students = [],
    marks = {},
    maxTheory = 100,
    maxPractical = 0,
    hasPractical = false,
    requirePractical = false
}) {
    const theoryLimit = Number(maxTheory ?? 100);
    const practicalLimit = Number(maxPractical ?? 0);

    for (const student of students) {
        const record = marks[student.rollnumber];
        const theory = record?.theory ?? "";
        const practical = record?.practical ?? "";
        const studentName = `${student.firstname || ""} ${student.lastname || ""}`.trim() || student.rollnumber;

        if (theory === "") {
            return {
                valid: false,
                message: `Missing theory score for ${studentName}`
            };
        }

        const theoryNum = Number(theory);
        if (!Number.isFinite(theoryNum) || theoryNum < 0) {
            return {
                valid: false,
                message: `Theory score for ${studentName} cannot be negative.`
            };
        }
        if (theoryNum > theoryLimit) {
            return {
                valid: false,
                message: `Theory score for ${studentName} exceeds maximum (${theoryLimit}).`
            };
        }

        if (hasPractical) {
            if (requirePractical && practical === "") {
                return {
                    valid: false,
                    message: `Missing practical score for ${studentName}`
                };
            }
            if (practical !== "") {
                const practicalNum = Number(practical);
                if (!Number.isFinite(practicalNum) || practicalNum < 0) {
                    return {
                        valid: false,
                        message: `Practical score for ${studentName} cannot be negative.`
                    };
                }
                if (practicalNum > practicalLimit) {
                    return {
                        valid: false,
                        message: `Practical score for ${studentName} exceeds maximum (${practicalLimit}).`
                    };
                }
            }
        }
    }

    return { valid: true, message: "" };
}
