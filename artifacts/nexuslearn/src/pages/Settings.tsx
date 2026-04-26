import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { isLoggedIn, clearToken } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, User, Mail, Calendar, Lock, LogOut, Save, Eye, EyeOff } from "lucide-react";

function ageToYearGroup(age: number | null | undefined): string {
  if (!age || age <= 15) return "Year 10 (GCSE)";
  if (age === 16) return "Year 11 (GCSE Higher)";
  if (age >= 17) return "Year 12 (A-Level)";
  return "Year 10";
}

async function patchProfile(body: { username?: string; email?: string; age?: number | null }): Promise<{ ok: boolean; error?: string; user?: any }> {
  const token = localStorage.getItem("nexuslearn_token");
  try {
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error ?? "Update failed" };
    return { ok: true, user: data };
  } catch {
    return { ok: false, error: "Network issue. Try again." };
  }
}

async function changePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean; error?: string }> {
  const token = localStorage.getItem("nexuslearn_token");
  try {
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error ?? "Update failed" };
    return { ok: true };
  } catch {
    return { ok: false, error: "Network issue. Try again." };
  }
}

export default function Settings() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });

  // Profile fields
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [age, setAge] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setUsername(user.username ?? "");
      setEmail(user.email ?? "");
      setAge(user.age != null ? String(user.age) : "");
    }
  }, [user]);

  const profileChanged =
    user && (
      username.trim() !== user.username ||
      email.trim() !== user.email ||
      (age === "" ? user.age != null : parseInt(age, 10) !== user.age)
    );

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profileChanged || savingProfile) return;

    if (!username.trim()) {
      toast({ title: "Username required", description: "You need a username.", variant: "destructive" });
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Invalid email", description: "Enter a valid email address.", variant: "destructive" });
      return;
    }
    let parsedAge: number | null | undefined = undefined;
    if (age !== "") {
      const n = parseInt(age, 10);
      if (isNaN(n) || n < 10 || n > 25) {
        toast({ title: "Invalid age", description: "Age must be between 10 and 25.", variant: "destructive" });
        return;
      }
      parsedAge = n;
    } else {
      parsedAge = null;
    }

    setSavingProfile(true);
    const body: { username?: string; email?: string; age?: number | null } = {};
    if (username.trim() !== user!.username) body.username = username.trim();
    if (email.trim() !== user!.email) body.email = email.trim();
    if (parsedAge !== user!.age) body.age = parsedAge;

    const result = await patchProfile(body);
    setSavingProfile(false);

    if (!result.ok) {
      toast({ title: "Couldn't save", description: result.error, variant: "destructive" });
      return;
    }
    toast({ title: "Profile updated", description: "Your changes are saved." });
    queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (savingPassword) return;
    if (!currentPassword) {
      toast({ title: "Current password required", description: "Confirm your current password.", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Password too short", description: "Use at least 6 characters.", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords don't match", description: "New password and confirmation must match.", variant: "destructive" });
      return;
    }

    setSavingPassword(true);
    const result = await changePassword(currentPassword, newPassword);
    setSavingPassword(false);

    if (!result.ok) {
      toast({ title: "Couldn't change password", description: result.error, variant: "destructive" });
      return;
    }
    toast({ title: "Password updated", description: "Your new password is in effect." });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  function handleLogout() {
    clearToken();
    queryClient.clear();
    navigate("/");
  }

  const inputBase: React.CSSProperties = {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "hsl(220 14% 90%)",
  };

  return (
    <div className="min-h-screen pb-24 relative overflow-hidden" style={{ background: "#0d0a18" }}>
      {/* Ambient blobs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%)", filter: "blur(50px)" }} />
        <div className="absolute top-40 right-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(20,178,220,0.15) 0%, transparent 70%)", filter: "blur(50px)" }} />
        <div className="absolute bottom-20 left-1/3 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(91,212,156,0.1) 0%, transparent 70%)", filter: "blur(50px)" }} />
      </div>

      <header className="relative z-20 px-5 pt-7 pb-4 flex items-center gap-3">
        <button
          onClick={() => navigate("/dashboard")}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 75%)" }}
          data-testid="button-back"
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "hsl(220 14% 92%)", letterSpacing: "-0.02em" }}>Settings</h1>
          <p className="text-xs" style={{ color: "hsl(240 5% 60%)" }}>Manage your profile and security</p>
        </div>
      </header>

      <div className="px-5 pt-2 relative z-10 space-y-5">
        {/* Profile section */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-5"
          style={{
            background: "rgba(20,15,35,0.6)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          }}
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(168,85,247,0.18)", color: "hsl(270 80% 75%)" }}>
              <User size={15} />
            </div>
            <h2 className="text-base font-semibold" style={{ color: "hsl(220 14% 90%)" }}>Profile</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <Field icon={<User size={13} />} label="Username">
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Your username"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                style={inputBase}
                data-testid="input-username"
              />
            </Field>

            <Field icon={<Mail size={13} />} label="Email">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@school.ac.uk"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                style={inputBase}
                data-testid="input-email"
              />
              <p className="text-[10px] mt-1.5" style={{ color: "hsl(240 5% 50%)" }}>We verify the domain exists.</p>
            </Field>

            <Field icon={<Calendar size={13} />} label="Age">
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={10}
                  max={25}
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  placeholder="15"
                  className="w-24 px-3.5 py-2.5 rounded-xl text-sm outline-none"
                  style={inputBase}
                  data-testid="input-age"
                />
                {age && !isNaN(parseInt(age, 10)) && (
                  <span className="text-xs px-3 py-1.5 rounded-full" style={{
                    background: "rgba(20,178,220,0.12)",
                    border: "1px solid rgba(20,178,220,0.25)",
                    color: "hsl(191 85% 70%)",
                  }}>
                    {ageToYearGroup(parseInt(age, 10))}
                  </span>
                )}
              </div>
              <p className="text-[10px] mt-1.5" style={{ color: "hsl(240 5% 50%)" }}>Used to set your study difficulty.</p>
            </Field>

            <motion.button
              type="submit"
              disabled={!profileChanged || savingProfile}
              whileHover={profileChanged && !savingProfile ? { scale: 1.01 } : {}}
              whileTap={profileChanged && !savingProfile ? { scale: 0.98 } : {}}
              className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              style={
                profileChanged && !savingProfile
                  ? {
                      background: "linear-gradient(135deg, hsl(270 80% 60%), hsl(191 85% 55%))",
                      color: "white",
                      boxShadow: "0 8px 24px rgba(168,85,247,0.35)",
                    }
                  : {
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "hsl(240 5% 50%)",
                      cursor: "not-allowed",
                    }
              }
              data-testid="button-save-profile"
            >
              <Save size={14} />
              {savingProfile ? "Saving..." : profileChanged ? "Save changes" : "No changes"}
            </motion.button>
          </form>
        </motion.section>

        {/* Password section */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-2xl p-5"
          style={{
            background: "rgba(20,15,35,0.6)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          }}
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(20,178,220,0.18)", color: "hsl(191 85% 65%)" }}>
              <Lock size={15} />
            </div>
            <h2 className="text-base font-semibold" style={{ color: "hsl(220 14% 90%)" }}>Change password</h2>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <Field icon={<Lock size={13} />} label="Current password">
              <PasswordInput
                value={currentPassword}
                onChange={setCurrentPassword}
                show={showCurrent}
                toggle={() => setShowCurrent(s => !s)}
                placeholder="Confirm current"
                style={inputBase}
                testId="input-current-password"
                autoComplete="current-password"
              />
            </Field>

            <Field icon={<Lock size={13} />} label="New password">
              <PasswordInput
                value={newPassword}
                onChange={setNewPassword}
                show={showNew}
                toggle={() => setShowNew(s => !s)}
                placeholder="At least 6 characters"
                style={inputBase}
                testId="input-new-password"
                autoComplete="new-password"
              />
            </Field>

            <Field icon={<Lock size={13} />} label="Confirm new password">
              <PasswordInput
                value={confirmPassword}
                onChange={setConfirmPassword}
                show={showNew}
                toggle={() => setShowNew(s => !s)}
                placeholder="Type it again"
                style={inputBase}
                testId="input-confirm-password"
                autoComplete="new-password"
              />
            </Field>

            <motion.button
              type="submit"
              disabled={savingPassword || !currentPassword || !newPassword}
              whileHover={!savingPassword && currentPassword && newPassword ? { scale: 1.01 } : {}}
              whileTap={!savingPassword && currentPassword && newPassword ? { scale: 0.98 } : {}}
              className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              style={
                !savingPassword && currentPassword && newPassword
                  ? {
                      background: "linear-gradient(135deg, hsl(191 85% 55%), hsl(270 80% 60%))",
                      color: "white",
                      boxShadow: "0 8px 24px rgba(20,178,220,0.35)",
                    }
                  : {
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "hsl(240 5% 50%)",
                      cursor: "not-allowed",
                    }
              }
              data-testid="button-save-password"
            >
              <Lock size={14} />
              {savingPassword ? "Updating..." : "Update password"}
            </motion.button>
          </form>
        </motion.section>

        {/* Danger / sign out */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl p-5"
          style={{
            background: "rgba(20,15,35,0.6)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(239,68,68,0.18)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: "hsl(220 14% 88%)" }}>Sign out</p>
              <p className="text-xs mt-0.5" style={{ color: "hsl(240 5% 55%)" }}>You can sign back in any time.</p>
            </div>
            <motion.button
              onClick={handleLogout}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
              style={{
                background: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.3)",
                color: "hsl(0 75% 70%)",
              }}
              data-testid="button-logout"
            >
              <LogOut size={14} />Sign out
            </motion.button>
          </div>
        </motion.section>

        <p className="text-center text-[10px] pt-2" style={{ color: "hsl(240 5% 35%)" }}>
          Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"} · Member level {user?.level ?? 1}
        </p>
      </div>

      <BottomNav />
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-semibold mb-1.5" style={{ color: "hsl(240 5% 55%)" }}>
        <span style={{ color: "hsl(240 5% 65%)" }}>{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  show,
  toggle,
  placeholder,
  style,
  testId,
  autoComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  toggle: () => void;
  placeholder: string;
  style: React.CSSProperties;
  testId: string;
  autoComplete: string;
}) {
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full px-3.5 py-2.5 pr-10 rounded-xl text-sm outline-none"
        style={style}
        data-testid={testId}
      />
      <button
        type="button"
        onClick={toggle}
        className="absolute right-3 top-1/2 -translate-y-1/2"
        style={{ color: "hsl(240 5% 50%)" }}
        tabIndex={-1}
      >
        {show ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );
}
