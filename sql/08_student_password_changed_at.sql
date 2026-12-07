BEGIN;

-- ============================================================
-- Student Forced Password Change & 180-Day Expiry
-- Adds password_changed_at to public.students (student-only).
-- NULL indicates first login or an admin-triggered reset.
-- ============================================================

ALTER TABLE public.students
    ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ DEFAULT NULL;

COMMIT;
