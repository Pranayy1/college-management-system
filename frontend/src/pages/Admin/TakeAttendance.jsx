import { useEffect, useState, useMemo, useCallback } from "react";
import api from "../../utils/api";
import ConfirmSaveModal from "../../components/modals/ConfirmSaveModal.jsx";
import ConfirmDeleteModal from "../../components/modals/ConfirmDeleteModal.jsx";
import Toast from "../../components/ui/Toast.jsx";
import AttendanceGridTable from "../../components/attendance/AttendanceGridTable.jsx";
import {
    AttendanceHolidayBanner,
    AttendanceStatusCapsule
} from "../../components/attendance/AttendanceStatusControls.jsx";
import {
    VALID_STUDENT_STATUSES,
    buildAttendancePayloadRecords,
    buildDefaultAttendanceMap,
    summarizeAttendanceStatuses
} from "../../utils/attendanceStatus.js";
import {
    CheckSquare,
    Filter,
    RotateCcw,
    Save,
    AlertCircle,
    ListChecks,
    CheckCircle2
} from "lucide-react";

const TakeAttendance = () => {
    const token = localStorage.getItem("token");

    const [courses, setCourses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [existingDates, setExistingDates] = useState([]);

    const [selectedCourse, setSelectedCourse] = useState("");
    const [selectedSem, setSelectedSem] = useState("");
    const [selectedSubject, setSelectedSubject] = useState("");
    const [selectedDate, setSelectedDate] = useState("");

    const [attendanceByStudent, setAttendanceByStudent] = useState({});

    const [error, setError] = useState("");
    const [toast, setToast] = useState(null);

    const [showSaveModal, setShowSaveModal] = useState(false);
    const [savingAttendance, setSavingAttendance] = useState(false);
    const [holidayModalMode, setHolidayModalMode] = useState(null); // "mark" | "remove" | null
    const [savingHoliday, setSavingHoliday] = useState(false);

    /* ================= ACTION: RESET ================= */
    const handleReset = () => {
        setSelectedCourse("");
        setSelectedSem("");
        setSelectedSubject("");
        setSelectedDate("");
        setAttendanceByStudent({});
        setExistingDates([]);
        setError("");
    };

    /* ================= FETCH COURSES ================= */

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const res = await api.get("/api/courses", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCourses(res.data || []);
            } catch {
                setError("Failed to load courses.");
            }
        };
        fetchCourses();
    }, [token]);

    /* ================= DERIVED SEM/YEAR OPTIONS ================= */

    const selectedCourseObj = useMemo(() => {
        return courses.find(c => c.course_code === selectedCourse);
    }, [courses, selectedCourse]);

    const semLabel =
        selectedCourseObj?.sem_or_year?.toLowerCase() === "year"
            ? "Year"
            : "Semester";

    const semesterOptions = useMemo(() => {
        if (!selectedCourseObj) return [];
        const total = Number(selectedCourseObj.total_semesters);
        return Array.from({ length: total }, (_, i) => i + 1);
    }, [selectedCourseObj]);

    /* ================= FETCH SUBJECTS + STUDENTS ================= */

    useEffect(() => {
        if (!selectedCourse || !selectedSem) return;

        const loadData = async () => {
            try {
                const [subRes, stuRes] = await Promise.all([
                    api.get(
                        `/api/subjects?course_code=${selectedCourse}&sem=${selectedSem}`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    ),
                    api.get(
                        `/api/attendance/students?course=${selectedCourse}&sem=${selectedSem}`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    )
                ]);

                const loadedStudents = stuRes.data || [];
                setSubjects(subRes.data || []);
                setStudents(loadedStudents);

                setSelectedSubject("");
                setSelectedDate("");
                setAttendanceByStudent(buildDefaultAttendanceMap(loadedStudents, "A"));
                setExistingDates([]);
                setError("");
            } catch {
                setError("Failed to load subjects or students.");
            }
        };

        loadData();
    }, [selectedCourse, selectedSem, token]);

    /* ================= FETCH EXISTING DATES ================= */

    const fetchExistingDates = useCallback(async () => {
        if (!selectedSubject || !selectedCourse || !selectedSem) {
            setExistingDates([]);
            return;
        }
        try {
            const res = await api.get(
                `/api/attendance/dates?subjectcode=${selectedSubject}&courcecode=${selectedCourse}&semoryear=${selectedSem}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setExistingDates(
                (res.data || []).map((d) => ({
                    date: String(d.date).slice(0, 10),
                    is_holiday: Boolean(d.is_holiday)
                }))
            );
        } catch {
            setExistingDates([]);
        }
    }, [selectedSubject, selectedCourse, selectedSem, token]);

    useEffect(() => {
        if (!selectedSubject) return;
        fetchExistingDates();
    }, [selectedSubject, fetchExistingDates]);

    /* ================= DERIVED SESSION STATE ================= */

    const existingSession = useMemo(() => {
        if (!selectedDate) return null;
        return existingDates.find((d) => d.date === selectedDate) || null;
    }, [existingDates, selectedDate]);

    const isHoliday = Boolean(existingSession?.is_holiday);
    const hasExistingRegularSession = Boolean(existingSession && !existingSession.is_holiday);

    const statusCounts = useMemo(
        () => summarizeAttendanceStatuses(students, attendanceByStudent),
        [students, attendanceByStudent]
    );

    /* ================= STATUS HANDLERS ================= */

    const setStudentStatus = useCallback((studentId, status) => {
        if (!VALID_STUDENT_STATUSES.has(status)) return;
        setAttendanceByStudent(previous => ({
            ...previous,
            [studentId]: status
        }));
    }, []);

    const fillRangeStatus = useCallback((studentIds, status) => {
        if (!VALID_STUDENT_STATUSES.has(status) || !studentIds.length) return;
        setAttendanceByStudent(previous => {
            const next = { ...previous };
            studentIds.forEach((id) => {
                next[id] = status;
            });
            return next;
        });
    }, []);

    const handleMarkAll = useCallback((status) => {
        if (!VALID_STUDENT_STATUSES.has(status)) return;
        setAttendanceByStudent(buildDefaultAttendanceMap(students, status));
    }, [students]);

    /* ================= MODAL ESCAPE HANDLER ================= */

    useEffect(() => {
        if (!showSaveModal && !holidayModalMode) return;
        const handleKeyDown = (event) => {
            if (event.key !== "Escape") return;
            if (showSaveModal && !savingAttendance) {
                event.preventDefault();
                setShowSaveModal(false);
            } else if (holidayModalMode && !savingHoliday) {
                event.preventDefault();
                setHolidayModalMode(null);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [showSaveModal, savingAttendance, holidayModalMode, savingHoliday]);

    /* ================= SAVE ================= */

    const saveAttendance = async () => {
        if (!selectedSubject || !selectedDate) {
            setError("Select subject and date.");
            return;
        }

        if (isHoliday) {
            setError("This session is marked as a Holiday. Remove Holiday before saving attendance.");
            return;
        }

        if (hasExistingRegularSession) {
            setError("Attendance already exists for this date.");
            return;
        }

        try {
            setSavingAttendance(true);
            const records = buildAttendancePayloadRecords(students, attendanceByStudent);

            await api.post(
                "/api/attendance",
                {
                    subjectcode: selectedSubject,
                    date: selectedDate,
                    courcecode: selectedCourse,
                    semoryear: Number(selectedSem),
                    records
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setToast({ type: "success", message: "Attendance saved successfully!" });
            setError("");
            setAttendanceByStudent(buildDefaultAttendanceMap(students, "A"));
            await fetchExistingDates();
        } catch (err) {
            const apiError = err.response?.data?.message || "Failed to save attendance.";
            setError(apiError);
            setToast({ type: "error", message: apiError });
        } finally {
            setSavingAttendance(false);
        }
    };

    /* ================= HOLIDAY ================= */

    const handleConfirmHolidayToggle = async () => {
        if (!selectedSubject || !selectedDate || !selectedCourse || !selectedSem) return;
        const targetIsHoliday = holidayModalMode === "mark";
        try {
            setSavingHoliday(true);
            const res = await api.patch(
                "/api/attendance/holiday",
                {
                    subjectcode: selectedSubject,
                    date: selectedDate,
                    courcecode: selectedCourse,
                    semoryear: Number(selectedSem),
                    is_holiday: targetIsHoliday
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setHolidayModalMode(null);
            setError("");
            setAttendanceByStudent(buildDefaultAttendanceMap(students, "A"));
            await fetchExistingDates();
            setToast({
                type: "success",
                message:
                    res.data?.message ||
                    (targetIsHoliday ? "Session marked as Holiday." : "Holiday removed for session.")
            });
        } catch (err) {
            const apiError = err.response?.data?.message || "Failed to update holiday status.";
            setHolidayModalMode(null);
            setError(apiError);
            setToast({ type: "error", message: apiError });
        } finally {
            setSavingHoliday(false);
        }
    };

    const isFormReady =
        selectedCourse &&
        selectedSem &&
        selectedSubject &&
        selectedDate;

    const canSave = Boolean(
        isFormReady &&
        students.length > 0 &&
        !isHoliday &&
        !hasExistingRegularSession &&
        !savingAttendance
    );

    return (
        <div className="min-h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans">

            {/* PLATFORM HEADER - GLASSMORPHISM */}
            <header className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 text-white rounded-lg shadow-md shadow-blue-500/20">
                            <CheckSquare className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight leading-tight">Log Attendance</h1>
                            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest hidden sm:block">Admin Attendance</p>
                        </div>
                    </div>
                    <button onClick={handleReset} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors">
                        <RotateCcw className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Reset Form</span>
                    </button>
                </div>
            </header>

            {/* MAIN CONTENT AREA */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 space-y-6">

                {/* ERROR STATE */}
                {error && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-sm font-semibold animate-in slide-in-from-top-2">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                {hasExistingRegularSession && (
                    <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl text-amber-800 dark:text-amber-300 text-sm font-semibold">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p>Attendance is already recorded for {selectedDate}. Use Edit Attendance to modify student statuses, or mark the session as Holiday below.</p>
                    </div>
                )}

                {/* FILTER CARD */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-6 transition-all">
                    <div className="flex items-center gap-2 mb-4">
                        <Filter className="w-4 h-4 text-blue-500" />
                        <h2 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Class Parameters</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <select value={selectedCourse} onChange={(e) => { setSelectedCourse(e.target.value); setSelectedSem(""); setError(""); }}
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer">
                            <option value="">Course...</option>
                            {courses.map(course => <option key={course.id} value={course.course_code}>{course.course_name}</option>)}
                        </select>

                        <select value={selectedSem} onChange={(e) => { setSelectedSem(e.target.value); setError(""); }} disabled={!selectedCourse}
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100 disabled:opacity-40 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer">
                            <option value="">{semLabel}...</option>
                            {semesterOptions.map(num => <option key={num} value={num}>{semLabel} {num}</option>)}
                        </select>

                        <select value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setError(""); }} disabled={!selectedSem}
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100 disabled:opacity-40 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer">
                            <option value="">Subject...</option>
                            {subjects.map(sub => <option key={sub.subjectcode} value={sub.subjectcode}>{sub.subjectname}</option>)}
                        </select>

                        <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setError(""); }}
                               className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
                    </div>
                </section>

                {/* ATTENDANCE LEDGER */}
                {isFormReady ? (
                    <div className="space-y-4">
                        <AttendanceStatusCapsule
                            counts={isHoliday ? null : statusCounts}
                            isHoliday={isHoliday}
                            canModifySession={true}
                            onMarkAll={!hasExistingRegularSession ? handleMarkAll : null}
                            onRequestHolidayToggle={() => setHolidayModalMode(isHoliday ? "remove" : "mark")}
                            savingHoliday={savingHoliday}
                        />

                        {isHoliday ? (
                            <AttendanceHolidayBanner
                                date={selectedDate}
                                canModifySession={true}
                                onRemoveHoliday={() => setHolidayModalMode("remove")}
                                savingHoliday={savingHoliday}
                            />
                        ) : (
                            <AttendanceGridTable
                                students={students}
                                attendanceByStudent={attendanceByStudent}
                                onStatusChange={setStudentStatus}
                                onFillRange={fillRangeStatus}
                                onRequestSave={() => {
                                    if (canSave) setShowSaveModal(true);
                                }}
                                editable={!hasExistingRegularSession}
                                accent="blue"
                            />
                        )}
                    </div>
                ) : (
                    /* MODERN EMPTY STATE */
                    <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center px-4 shadow-sm">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl mb-4 border border-slate-100 dark:border-slate-800">
                            <ListChecks className="w-8 h-8 text-blue-500" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">Awaiting Configuration</h2>
                        <p className="text-sm text-slate-500 mt-1 max-w-xs">Complete the hierarchy and select a date to load the attendance ledger.</p>
                    </div>
                )}
            </main>

            {/* STICKY BOTTOM ACTION BAR */}
            {isFormReady && students.length > 0 && !isHoliday && (
                <div className="sticky bottom-0 mt-auto w-full z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
                    <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                        <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-slate-500">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            Recording for {students.length} students
                        </div>
                        <button
                            onClick={() => setShowSaveModal(true)}
                            disabled={!canSave}
                            className={`w-full sm:w-auto px-8 py-3 rounded-xl text-sm font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2
                                ${canSave ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"}
                            `}
                        >
                            <Save className="w-4 h-4" /> Save Attendance
                        </button>
                    </div>
                </div>
            )}

            {/* MODALS & TOASTS */}
            <ConfirmSaveModal
                show={showSaveModal}
                title="Confirm Data Sync"
                message={`Submit official attendance records for ${selectedDate}? This action logs data to the central server.`}
                confirmText="Save Records"
                loading={savingAttendance}
                onCancel={() => setShowSaveModal(false)}
                onConfirm={() => {
                    setShowSaveModal(false);
                    saveAttendance();
                }}
            />

            <ConfirmDeleteModal
                show={holidayModalMode === "mark"}
                title="Mark Session as Holiday"
                message={`Mark ${selectedDate} as a Holiday for ${selectedSubject}? Any student attendance rows for this session will be deleted, and this date will be excluded from attendance totals.`}
                loading={savingHoliday}
                onCancel={() => setHolidayModalMode(null)}
                onConfirm={handleConfirmHolidayToggle}
            />

            <ConfirmSaveModal
                show={holidayModalMode === "remove"}
                title="Remove Holiday Status"
                message={`Remove Holiday status for ${selectedDate}? This converts the session into an ordinary empty session without restoring previous attendance rows.`}
                confirmText="Remove Holiday"
                loading={savingHoliday}
                onCancel={() => setHolidayModalMode(null)}
                onConfirm={handleConfirmHolidayToggle}
            />

            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
        </div>
    );
};

export default TakeAttendance;
