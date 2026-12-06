import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import api from "../../utils/api";
import ImportAttendanceModal from "./ImportAttendanceModal";
import ConfirmSaveModal from "../../components/modals/ConfirmSaveModal";
import ConfirmDeleteModal from "../../components/modals/ConfirmDeleteModal";
import AttendanceGridTable from "../../components/attendance/AttendanceGridTable";
import {
  AttendanceHolidayBanner,
  AttendanceStatusCapsule
} from "../../components/attendance/AttendanceStatusControls";
import {
  VALID_STUDENT_STATUSES,
  buildAttendancePayloadRecords,
  buildDefaultAttendanceMap,
  summarizeAttendanceStatuses
} from "../../utils/attendanceStatus";
import {
  CheckSquare,
  Filter,
  RotateCcw,
  Save,
  AlertCircle,
  ListChecks,
  CheckCircle2,
  FileUp
} from "lucide-react";

export default function FacultyTakeAttendance() {
  const token = localStorage.getItem("token");

  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [existingDates, setExistingDates] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState("");
  const [attendanceByStudent, setAttendanceByStudent] = useState({});

  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [holidayModalMode, setHolidayModalMode] = useState(null); // "mark" | "remove" | null
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingHoliday, setSavingHoliday] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const todayDate = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, []);

  useEffect(() => {
    const fetchAssignedSubjects = async () => {
      try {
        setLoadingSubjects(true);
        setError("");
        const res = await api.get("/api/faculty/assigned-subjects", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAssignedSubjects(res.data || []);
      } catch (err) {
        console.error("Assigned subjects fetch error:", err);
        setAssignedSubjects([]);
        setError("Failed to load assigned subjects.");
      } finally {
        setLoadingSubjects(false);
      }
    };
    if (token) fetchAssignedSubjects();
  }, [token]);

  const selectedSubjectObj = useMemo(() => {
    return assignedSubjects.find(
      (item) => String(item.subjectcode) === String(selectedSubject)
    );
  }, [assignedSubjects, selectedSubject]);

  const selectedCourse = selectedSubjectObj?.courcecode || "";
  const selectedSem = selectedSubjectObj?.semoryear || "";

  useEffect(() => {
    if (!selectedCourse || !selectedSem) {
      setStudents([]);
      setAttendanceByStudent({});
      return;
    }
    const fetchStudents = async () => {
      try {
        setLoadingStudents(true);
        setError("");
        setSuccess("");
        const res = await api.get(
          `/api/attendance/students?course=${selectedCourse}&sem=${selectedSem}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const loadedStudents = res.data || [];
        setStudents(loadedStudents);
        setAttendanceByStudent(buildDefaultAttendanceMap(loadedStudents, "A"));
      } catch (err) {
        console.error("Students fetch error:", err);
        setStudents([]);
        setAttendanceByStudent({});
        setError("Failed to load students.");
      } finally {
        setLoadingStudents(false);
      }
    };
    fetchStudents();
  }, [selectedCourse, selectedSem, token]);

  const fetchDates = useCallback(async () => {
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
        (res.data || []).map((item) => ({
          date: String(item.date).slice(0, 10),
          is_holiday: Boolean(item.is_holiday),
        }))
      );
    } catch (err) {
      console.error("Existing dates fetch error:", err);
      setExistingDates([]);
    }
  }, [selectedSubject, selectedCourse, selectedSem, token]);

  useEffect(() => {
    fetchDates();
  }, [fetchDates]);

  const todaySession = useMemo(() => {
    return existingDates.find((item) => item.date === todayDate) || null;
  }, [existingDates, todayDate]);

  const isHoliday = Boolean(todaySession?.is_holiday);
  const hasTodayRegularSession = Boolean(todaySession && !todaySession.is_holiday);

  const statusCounts = useMemo(
    () => summarizeAttendanceStatuses(students, attendanceByStudent),
    [students, attendanceByStudent]
  );

  const setStudentStatus = useCallback((studentId, status) => {
    if (!VALID_STUDENT_STATUSES.has(status)) return;
    setAttendanceByStudent((prev) => ({ ...prev, [studentId]: status }));
  }, []);

  const fillRangeStatus = useCallback((studentIds, status) => {
    if (!VALID_STUDENT_STATUSES.has(status) || !studentIds.length) return;
    setAttendanceByStudent((prev) => {
      const next = { ...prev };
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

  useEffect(() => {
    if (!showConfirmModal && !holidayModalMode && !showImportModal) return;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (showConfirmModal && !savingAttendance) {
        event.preventDefault();
        setShowConfirmModal(false);
      } else if (holidayModalMode && !savingHoliday) {
        event.preventDefault();
        setHolidayModalMode(null);
      } else if (showImportModal) {
        event.preventDefault();
        setShowImportModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showConfirmModal, savingAttendance, holidayModalMode, savingHoliday, showImportModal]);

  const resetAll = useCallback(() => {
    setSelectedSubject("");
    setAttendanceByStudent({});
    setStudents([]);
    setExistingDates([]);
    setError("");
    setSuccess("");
  }, []);

  const saveAttendance = async () => {
    if (!selectedSubject || !selectedCourse || !selectedSem) {
      setError("Please select a subject.");
      return;
    }
    if (isHoliday) {
      setError("Today's session is marked as a Holiday. Remove Holiday before saving attendance.");
      return;
    }
    if (hasTodayRegularSession) {
      setError("Today's attendance has already been taken for this subject.");
      setTimeout(() => {
        resetAll();
      }, 1500);
      return;
    }
    try {
      setSavingAttendance(true);
      setShowConfirmModal(false);
      const records = buildAttendancePayloadRecords(students, attendanceByStudent);
      await api.post(
        "/api/attendance",
        {
          subjectcode: selectedSubject,
          date: todayDate,
          courcecode: selectedCourse,
          semoryear: Number(selectedSem),
          records,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess("Attendance saved successfully for today.");
      setError("");
      setTimeout(() => {
        resetAll();
      }, 1200);
    } catch (err) {
      console.error("Save attendance error:", err);
      setError(err?.response?.data?.message || "Failed to save attendance.");
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleConfirmHolidayToggle = async () => {
    if (!selectedSubject || !selectedCourse || !selectedSem) return;
    const targetIsHoliday = holidayModalMode === "mark";
    try {
      setSavingHoliday(true);
      const res = await api.patch(
        "/api/attendance/holiday",
        {
          subjectcode: selectedSubject,
          date: todayDate,
          courcecode: selectedCourse,
          semoryear: Number(selectedSem),
          is_holiday: targetIsHoliday,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setHolidayModalMode(null);
      setError("");
      setAttendanceByStudent(buildDefaultAttendanceMap(students, "A"));
      await fetchDates();
      setSuccess(
        res.data?.message ||
          (targetIsHoliday ? "Today's session marked as Holiday." : "Holiday removed for today's session.")
      );
    } catch (err) {
      console.error("Holiday toggle error:", err);
      setHolidayModalMode(null);
      setError(err?.response?.data?.message || "Failed to update holiday status.");
    } finally {
      setSavingHoliday(false);
    }
  };

  const isReady = selectedSubject && selectedCourse && selectedSem;
  const isFormReady = isReady && students.length > 0 && !isHoliday;
  const canSave = isFormReady && !hasTodayRegularSession && !savingAttendance;

  const outletContext = useOutletContext();
  const registerShortcutActions = outletContext?.registerShortcutActions;

  useEffect(() => {
    if (!registerShortcutActions) return undefined;
    registerShortcutActions({
      "open-import-data": () => {
        if (isReady && !isHoliday && !hasTodayRegularSession) {
          setError("");
          setSuccess("");
          setShowImportModal(true);
        }
      },
    });
    return () => registerShortcutActions({});
  }, [registerShortcutActions, isReady, isHoliday, hasTodayRegularSession]);

  return (
    <div className="min-h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans">

      {/* ── HEADER — scrolls with page, no sticky ── */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 text-white rounded-lg shadow-md shadow-blue-500/20">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight leading-tight">Log Attendance</h1>
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest hidden sm:block">Faculty Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => { setError(""); setSuccess(""); setShowImportModal(true); }}
              disabled={!isReady || isHoliday || hasTodayRegularSession}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-md transition-colors disabled:opacity-30"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import Data</span>
            </button>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

            <button
              onClick={resetAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Form</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 space-y-6">

        {/* Error / Success banners */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-sm font-semibold animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-emerald-600 dark:text-emerald-400 text-sm font-semibold animate-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <p>{success}</p>
          </div>
        )}
        {hasTodayRegularSession && (
          <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl text-amber-800 dark:text-amber-300 text-sm font-semibold">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>Today&apos;s attendance has already been taken for this subject. Use Edit Attendance to update today&apos;s records, or mark today as a Holiday below.</p>
          </div>
        )}

        {/* ── STEP 1: Subject ── */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-6 transition-all">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-blue-500" />
            <h2 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
              Class Parameters
            </h2>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 ml-1 tracking-wider">
              Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                setAttendanceByStudent({});
                setError("");
                setSuccess("");
              }}
              disabled={loadingSubjects}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer disabled:opacity-40"
            >
              <option value="">{loadingSubjects ? "Loading..." : "Subject..."}</option>
              {assignedSubjects.map((sub, index) => (
                <option key={`${sub.subjectcode}-${index}`} value={sub.subjectcode}>
                  {sub.subjectname}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* ── STEP 2: APPEARS AFTER SUBJECT IS SELECTED — Course, Semester, Date ── */}
        {selectedSubjectObj && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-6 transition-all animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              {/* Course */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 ml-1 tracking-wider">
                  Course
                </label>
                <div className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100">
                  {selectedCourse}
                </div>
              </div>

              {/* Semester */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 ml-1 tracking-wider">
                  Semester
                </label>
                <div className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100">
                  Semester {selectedSem}
                </div>
              </div>

              {/* Date */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 ml-1 tracking-wider">
                  Date
                </label>
                <div className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100">
                  {todayDate}
                </div>
              </div>

            </div>
          </section>
        )}

        {/* ── STEP 3: ATTENDANCE LEDGER ── */}
        {isReady ? (
          loadingStudents ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center px-4 shadow-sm">
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading students...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <AttendanceStatusCapsule
                counts={isHoliday ? null : statusCounts}
                isHoliday={isHoliday}
                canModifySession={true}
                onMarkAll={!hasTodayRegularSession ? handleMarkAll : null}
                onRequestHolidayToggle={() => setHolidayModalMode(isHoliday ? "remove" : "mark")}
                savingHoliday={savingHoliday}
              />

              {isHoliday ? (
                <AttendanceHolidayBanner
                  date={todayDate}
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
                    if (canSave) setShowConfirmModal(true);
                  }}
                  editable={!hasTodayRegularSession}
                  accent="blue"
                />
              )}
            </div>
          )
        ) : (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center px-4 shadow-sm">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl mb-4 border border-slate-100 dark:border-slate-800">
              <ListChecks className="w-8 h-8 text-blue-500" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">
              Awaiting Configuration
            </h2>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Select a subject above to load the attendance ledger.
            </p>
          </div>
        )}
      </main>

      {/* ── STICKY BOTTOM ACTION BAR ── */}
      {isFormReady && (
        <div className="sticky bottom-0 mt-auto w-full z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-slate-500">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Recording for {students.length} students
            </div>
            <button
              onClick={() => setShowConfirmModal(true)}
              disabled={!canSave}
              className="w-full sm:w-auto px-8 py-3 rounded-xl text-sm font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {savingAttendance ? "Processing..." : "Save Attendance"}
            </button>
          </div>
        </div>
      )}

      {/* ── MODALS ── */}
      {showImportModal && (
        <ImportAttendanceModal
          onClose={() => setShowImportModal(false)}
          token={token}
          subjectcode={selectedSubject}
          courcecode={selectedCourse}
          semoryear={selectedSem}
          date={todayDate}
          onImportSuccess={() => {
            setSuccess("Attendance imported successfully.");
            setError("");
            fetchDates();
            setTimeout(() => {
              setShowImportModal(false);
              resetAll();
            }, 1500);
          }}
        />
      )}

      <ConfirmSaveModal
        show={showConfirmModal}
        title="Confirm Data Sync"
        message="Are you sure you want to save today's attendance for this subject? This action logs data to the central server."
        confirmText="Save Attendance"
        loading={savingAttendance}
        onCancel={() => setShowConfirmModal(false)}
        onConfirm={saveAttendance}
      />

      <ConfirmDeleteModal
        show={holidayModalMode === "mark"}
        title="Mark Session as Holiday"
        message={`Mark ${todayDate} as a Holiday for ${selectedSubject}? Any student attendance rows for today's session will be deleted, and this date will be excluded from attendance totals.`}
        loading={savingHoliday}
        onCancel={() => setHolidayModalMode(null)}
        onConfirm={handleConfirmHolidayToggle}
      />

      <ConfirmSaveModal
        show={holidayModalMode === "remove"}
        title="Remove Holiday Status"
        message={`Remove Holiday status for ${todayDate}? This converts today's session into an ordinary empty session without restoring previous attendance rows.`}
        confirmText="Remove Holiday"
        loading={savingHoliday}
        onCancel={() => setHolidayModalMode(null)}
        onConfirm={handleConfirmHolidayToggle}
      />
    </div>
  );
}
