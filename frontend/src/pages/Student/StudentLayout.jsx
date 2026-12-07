import { useEffect, useState } from "react";
import api from "../../utils/api";
import AppLayout from "../../components/layout/AppLayout";
import ForceChangePasswordModal from "../../components/modals/ForceChangePasswordModal";
import Toast from "../../components/ui/Toast.jsx";
import { studentNavigation } from "../../config/navigation";
import { resolveImageUrl } from "../../utils/imageUrl";

const StudentLayout = () => {
  const token = localStorage.getItem("token");

  const [mustChangePassword, setMustChangePassword] = useState(
    () => localStorage.getItem("mustChangePassword") === "true"
  );
  const [passwordChangeReason, setPasswordChangeReason] = useState(
    () => localStorage.getItem("passwordChangeReason") || "FIRST_LOGIN"
  );
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const handlePolicyRequired = (event) => {
      const reason =
        event?.detail?.reason ||
        localStorage.getItem("passwordChangeReason") ||
        "FIRST_LOGIN";
      setPasswordChangeReason(reason);
      setMustChangePassword(true);
    };

    window.addEventListener(
      "student-password-change-required",
      handlePolicyRequired
    );
    return () => {
      window.removeEventListener(
        "student-password-change-required",
        handlePolicyRequired
      );
    };
  }, []);

  useEffect(() => {
    if (!token) return undefined;

    let cancelled = false;
    const verifyPasswordStatus = async () => {
      try {
        const res = await api.get("/api/auth/password-status", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;

        if (res.data?.mustChangePassword) {
          const reason = res.data.reason || "FIRST_LOGIN";
          localStorage.setItem("mustChangePassword", "true");
          localStorage.setItem("passwordChangeReason", reason);
          setPasswordChangeReason(reason);
          setMustChangePassword(true);
        } else {
          localStorage.removeItem("mustChangePassword");
          localStorage.removeItem("passwordChangeReason");
          setMustChangePassword(false);
        }
      } catch {
        // Handled by global response interceptor or layout auth flow
      }
    };

    verifyPasswordStatus();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handlePasswordUpdated = (data) => {
    if (data?.token) {
      localStorage.setItem("token", data.token);
    }
    localStorage.removeItem("mustChangePassword");
    localStorage.removeItem("passwordChangeReason");
    setMustChangePassword(false);
    setToast({
      type: "success",
      message: data?.message || "Password updated successfully.",
    });
    window.dispatchEvent(new Event("student-profile-updated"));
  };

  const getProfile = ({
                        user,
                        baseUrl,
                      }) => {
    return {
      image: resolveImageUrl(
          user?.profilepic,
          "/uploads/students/default.png",
          baseUrl
      ),
      fallbackImage: `${baseUrl}/uploads/students/default.png`,
      imageAlt: "Profile",
      title: user
          ? `${user.firstname || ""} ${user.lastname || ""}`.trim()
          : "Student",
      subtitle: "Student Portal",
      details: user
          ? [
            {
              label: "Roll Number",
              value: user.rollnumber || "N/A",
              monospace: true,
              bold: true,
            },
            {
              label: "Status",
              value: "Active",
              status: true,
              active: true,
            },
          ]
          : [],
    };
  };

  return (
      <>
        <AppLayout
            role="student"
            title="Student Panel"
            profileEndpoint="/api/student/profile"
            navigation={studentNavigation}
            updateEvent="student-profile-updated"
            getProfile={getProfile}
            lockContent={mustChangePassword}
            renderLockedOverlay={({ handleLogout }) => (
                <ForceChangePasswordModal
                    open={mustChangePassword}
                    reason={passwordChangeReason}
                    onSuccess={handlePasswordUpdated}
                    onLogout={handleLogout}
                />
            )}
        />
        {toast && (
            <Toast
                type={toast.type}
                message={toast.message}
                onClose={() => setToast(null)}
            />
        )}
      </>
  );
};

export default StudentLayout;
