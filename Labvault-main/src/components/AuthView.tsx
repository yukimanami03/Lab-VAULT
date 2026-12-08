import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Lock,
  ShieldCheck,
  User,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLab } from '../context/LabContext';
import { authViewStyles as s } from '../styles/AuthView.styles';
import {
  validateFullName,
  validatePassword,
  validateRoleTitle,
  validateStudentId,
  validateUsername,
} from '../utils/validation';
import { ConfirmDialog } from './ConfirmDialog';
import DEPT_LOGO_PATH from '../assets/images/CS_logo_01db0e1e.png';

type AuthMode = 'student-login' | 'student-register' | 'admin-login';

interface PendingAuthConfirm {
  title: string;
  message: string;
  details?: { label: string; value: string }[];
  confirmLabel: string;
  variant?: 'primary' | 'danger' | 'warning';
  action: () => Promise<void>;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw || /\s/.test(pw)) {
    return { score: 0, label: /\s/.test(pw) ? 'Spaces not allowed' : 'Enter password', color: 'bg-red-500' };
  }
  const check = validatePassword(pw);
  if (!check.valid) {
    return { score: 1, label: 'Weak', color: 'bg-amber-500' };
  }
  const hasUpper = /[A-Z]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  if (pw.length >= 12 && hasUpper && hasSymbol) {
    return { score: 3, label: 'Strong', color: 'bg-[#315C43]' };
  }
  return { score: 2, label: 'Good', color: 'bg-[#315C43]' };
}

export function AuthView() {
  const { authStatus, programs, notify, loginStudent, registerStudent, loginAdmin, setupAdmin } = useLab();
  const [mode, setMode] = useState<AuthMode>('student-login');
  const [busy, setBusy] = useState(false);

  const [stuLoginId, setStuLoginId] = useState('');
  const [stuLoginPw, setStuLoginPw] = useState('');
  const [showStuLoginPw, setShowStuLoginPw] = useState(false);

  const [regId, setRegId] = useState('');
  const [regProgramId, setRegProgramId] = useState('');
  const [regYearLevel, setRegYearLevel] = useState('');
  const [regSection, setRegSection] = useState('');
  const [regName, setRegName] = useState('');
  const [regPw, setRegPw] = useState('');
  const [regConfirmPw, setRegConfirmPw] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [showRegConfirmPw, setShowRegConfirmPw] = useState(false);
  const [regAgreed, setRegAgreed] = useState(false);

  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPw, setShowAdminPw] = useState(false);

  const [setupUsername, setSetupUsername] = useState('');
  const [setupFullName, setSetupFullName] = useState('');
  const [setupTitle, setSetupTitle] = useState('Lead Lab Custodian');
  const [setupPw, setSetupPw] = useState('');
  const [setupConfirmPw, setSetupConfirmPw] = useState('');
  const [showSetupPw, setShowSetupPw] = useState(false);
  const [showSetupConfirmPw, setShowSetupConfirmPw] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<PendingAuthConfirm | null>(null);

  const idValidation = validateStudentId(regId);
  const regStrength = useMemo(() => getPasswordStrength(regPw), [regPw]);
  const setupStrength = useMemo(() => getPasswordStrength(setupPw), [setupPw]);
  const needsFirstRunAdminSetup = !authStatus.adminInitialized && !authStatus.envPasscodeActive;

  const runConfirmed = async () => {
    if (!confirmState) return;
    const action = confirmState.action;
    setConfirmState(null);
    await action();
  };

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = stuLoginId.trim();
    if (!cleanId || /\s/.test(cleanId)) {
      const msg = 'Enter your valid Student ID without spaces.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    if (!stuLoginPw || stuLoginPw.trim().length === 0 || /\s/.test(stuLoginPw)) {
      const msg = 'Password cannot be blank or contain spaces.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }

    setConfirmState({
      title: 'Confirm Student Sign In',
      message: 'Sign in to the LabVault Student Portal using these credentials?',
      details: [{ label: 'Student ID', value: cleanId }],
      confirmLabel: 'Sign In',
      action: async () => {
        setBusy(true);
        setFeedback(null);
        const res = await loginStudent(cleanId, stuLoginPw);
        setBusy(false);
        notify(res.ok ? 'success' : 'error', res.message);
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.message });
        }
      },
    });
  };

  const handleStudentRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const idCheck = validateStudentId(regId);
    if (!idCheck.valid) {
      const msg = idCheck.message || 'Invalid Student ID.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    if (!regProgramId || !regYearLevel || !/^[A-Za-z0-9]{1,5}$/.test(regSection.trim())) {
      const msg = 'Select your program and year level, and enter a valid section.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    const nameCheck = validateFullName(regName);
    if (!nameCheck.valid) {
      const msg = nameCheck.message || 'Invalid Full Name.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    const pwCheck = validatePassword(regPw);
    if (!pwCheck.valid) {
      const msg = pwCheck.message || 'Invalid password.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    if (regPw !== regConfirmPw) {
      const msg = 'Passwords do not match. Please verify both password fields.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    if (!regAgreed) {
      const msg = 'Please accept the laboratory equipment borrowing guidelines to continue.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }

    const cleanId = regId.trim();
    const selectedProgram = programs.find((program) => String(program.id) === regProgramId);
    if (!selectedProgram) {
      const msg = 'The selected program is no longer available. Refresh and try again.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    const cleanYear = Number(regYearLevel);
    const cleanSection = regSection.trim().toUpperCase();
    const cleanName = regName.trim().replace(/\s+/g, ' ');

    setConfirmState({
      title: 'Confirm Student Registration',
      message: 'Please verify your official WMSU - ESU Pagadian student details before creating your account.',
      details: [
        { label: 'Student ID', value: cleanId },
        { label: 'Program', value: `${selectedProgram.code} - ${selectedProgram.name}` },
        { label: 'Year & Section', value: `${cleanYear}${cleanSection}` },
        { label: 'Full Name', value: cleanName },
      ],
      confirmLabel: 'Confirm & Register',
      action: async () => {
        setBusy(true);
        setFeedback(null);
        const res = await registerStudent({
          studentId: cleanId,
          fullName: cleanName,
          programId: selectedProgram.id,
          yearLevel: cleanYear,
          section: cleanSection,
          password: regPw,
        });
        setBusy(false);
        notify(res.ok ? 'success' : 'error', res.message);
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.message });
        }
      },
    });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = adminUsername.trim().toLowerCase();
    const uCheck = validateUsername(cleanUser);
    if (!uCheck.valid) {
      const msg = uCheck.message || 'Enter a valid admin username.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    if (!adminPassword || adminPassword.trim().length === 0 || /\s/.test(adminPassword)) {
      const msg = 'Password cannot be blank or contain spaces.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }

    setConfirmState({
      title: 'Confirm Admin Console Sign In',
      message: 'Authenticate and open the LabVault Laboratory Administrator Console?',
      details: [{ label: 'Username', value: `@${cleanUser}` }],
      confirmLabel: 'Enter Admin Console',
      action: async () => {
        setBusy(true);
        setFeedback(null);
        const res = await loginAdmin(cleanUser, adminPassword);
        setBusy(false);
        notify(res.ok ? 'success' : 'error', res.message);
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.message });
        }
      },
    });
  };

  const handleFirstRunAdminSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = setupUsername.trim().toLowerCase();
    const cleanName = setupFullName.trim().replace(/\s+/g, ' ');
    const cleanTitle = setupTitle.trim().replace(/\s+/g, ' ');

    const uCheck = validateUsername(cleanUser);
    if (!uCheck.valid) {
      const msg = uCheck.message || 'Invalid custodian username.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    const nameCheck = validateFullName(cleanName, 'Custodian Full Name');
    if (!nameCheck.valid) {
      const msg = nameCheck.message || 'Invalid custodian full name.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    const titleCheck = validateRoleTitle(cleanTitle);
    if (!titleCheck.valid) {
      const msg = titleCheck.message || 'Invalid custodian title.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    const pwCheck = validatePassword(setupPw);
    if (!pwCheck.valid) {
      const msg = pwCheck.message || 'Invalid password.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }
    if (setupPw !== setupConfirmPw) {
      const msg = 'Passwords do not match. Please verify both password fields.';
      setFeedback({ type: 'error', text: msg });
      notify('error', msg);
      return;
    }

    setConfirmState({
      title: 'Initialize Lab Custodian Account',
      message: 'Claim the primary Laboratory Administrator account for this LabVault instance? This one-time setup locks automatically after creation.',
      details: [
        { label: 'Username', value: `@${cleanUser}` },
        { label: 'Full Name', value: cleanName },
        { label: 'Role / Title', value: cleanTitle },
      ],
      confirmLabel: 'Create Admin & Sign In',
      action: async () => {
        setBusy(true);
        setFeedback(null);
        const res = await setupAdmin({
          username: cleanUser,
          fullName: cleanName,
          title: cleanTitle,
          password: setupPw,
        });
        setBusy(false);
        notify(res.ok ? 'success' : 'error', res.message);
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.message });
        }
      },
    });
  };

  return (
    <div className={s.page}>
      <header className={s.header}>
        <a href="#top" className={s.brandLink}>
          <img
            src={DEPT_LOGO_PATH}
            alt="WMSU - ESU Pagadian Department of Computer Science Logo"
            referrerPolicy="no-referrer"
            className={s.brandLogo}
          />
          <span>LabVault</span>
        </a>
        <div className={s.headerSubtitle}>
          WMSU - ESU Pagadian · College of Computing Studies
        </div>
      </header>

      <main className={s.main}>
        <section className={s.showcasePanel}>
          <div className={s.showcaseLogoFrame}>
            <img
              src={DEPT_LOGO_PATH}
              alt="Department of Computer Science, College of Computing Studies, WMSU - ESU Pagadian"
              referrerPolicy="no-referrer"
              className={s.showcaseLogoImg}
            />
          </div>

          <div className={s.showcaseTextWrap}>
            <p className={s.showcaseDept}>Department of Computer Science</p>
            <p className={s.showcaseCollege}>College of Computing Studies · WMSU - ESU Pagadian</p>

            <div className={s.showcaseDivider} />

            <h1 className={s.showcaseTitle}>
              Computer Lab Equipment Borrowing System
            </h1>
            <p className={s.showcaseDesc}>
              Reserve lab laptops, microcontroller kits, networking gear, and testing instruments with live inventory and request tracking.
            </p>
          </div>
        </section>

        <section className={s.formCard}>
          <div className={s.modeGrid}>
            <button
              type="button"
              onClick={() => {
                setMode('student-login');
                setFeedback(null);
              }}
              className={s.modeButton(mode === 'student-login')}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('student-register');
                setFeedback(null);
              }}
              className={s.modeButton(mode === 'student-register')}
            >
              Student Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin-login');
                setFeedback(null);
              }}
              className={s.modeButton(mode === 'admin-login', true)}
            >
              Admin Login
            </button>
          </div>

          {feedback && (
            <div role="alert" className={s.feedbackBanner(feedback.type)}>
              {feedback.text}
            </div>
          )}

          <AnimatePresence mode="wait">
            {mode === 'student-login' && (
              <motion.form
                key="student-login"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleStudentLogin}
                className={s.formLogin}
              >
                <div>
                  <div className={s.formHeaderRow}>
                    <Cpu className={s.formHeaderIcon} />
                    <h2 className={s.formTitle}>Student Portal Sign In</h2>
                  </div>
                  <p className={s.formSubtitle}>
                    Sign in using your registered WMSU - ESU Pagadian Student ID and password.
                  </p>
                </div>

                <div>
                  <label htmlFor="stu-login-id" className={s.label}>
                    Student ID
                  </label>
                  <div className={s.inputWrap}>
                    <IdCard className={s.inputIcon} />
                    <input
                      id="stu-login-id"
                      type="text"
                      required
                      value={stuLoginId}
                      onChange={(e) => setStuLoginId(e.target.value)}
                      placeholder="2025-00101"
                      autoComplete="username"
                      className={s.inputMono}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="stu-login-pw" className={s.label}>
                    Password
                  </label>
                  <div className={s.inputWrap}>
                    <Lock className={s.inputIcon} />
                    <input
                      id="stu-login-pw"
                      type={showStuLoginPw ? 'text' : 'password'}
                      required
                      value={stuLoginPw}
                      onChange={(e) => setStuLoginPw(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className={s.inputPassword}
                    />
                    <button
                      type="button"
                      onClick={() => setShowStuLoginPw((prev) => !prev)}
                      className={s.pwToggle}
                      aria-label={showStuLoginPw ? 'Hide password' : 'Show password'}
                    >
                      {showStuLoginPw ? <EyeOff className={s.pwToggleIcon} /> : <Eye className={s.pwToggleIcon} />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={busy} className={s.submitStudentBtn}>
                  <span>{busy ? 'Signing in...' : 'Sign In to Student Portal'}</span>
                  <ArrowRight className={s.submitIcon} />
                </button>

                <p className={s.switchText}>
                  First time borrowing?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('student-register');
                      setFeedback(null);
                    }}
                    className={s.switchBtn}
                  >
                    Register student account
                  </button>
                </p>
              </motion.form>
            )}

            {mode === 'student-register' && (
              <motion.form
                key="student-register"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleStudentRegister}
                className={s.formRegister}
              >
                <div>
                  <div className={s.formHeaderRow}>
                    <UserPlus className={s.formHeaderIcon} />
                    <h2 className={s.formTitle}>Student Account Registration</h2>
                  </div>
                  <p className={s.formSubtitle}>
                    Create your CCS borrower account with your Student ID and a secure password (no spaces).
                  </p>
                </div>

                <div className={s.twoColGrid}>
                  <div>
                    <div className={s.labelRow}>
                      <label htmlFor="reg-id" className={s.labelInline}>
                        Student ID
                      </label>
                      {regId.trim().length > 0 && idValidation.valid && (
                        <span className={s.statusAvailable}>
                          <CheckCircle2 className={s.statusIcon} />
                          Valid ID
                        </span>
                      )}
                      {regId.trim().length > 0 && !idValidation.valid && (
                        <span className={s.statusTaken}>
                          Format: YYYY-NNNNN
                        </span>
                      )}
                    </div>
                    <div className={s.inputWrap}>
                      <IdCard className={s.inputIcon} />
                      <input
                        id="reg-id"
                        type="text"
                        required
                        minLength={3}
                        maxLength={10}
                        value={regId}
                        onChange={(e) => setRegId(e.target.value)}
                        placeholder="2025-00101"
                        className={s.inputRegId(regId.trim().length > 0 && !idValidation.valid)}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-program" className={s.label}>
                      Program
                    </label>
                    <div className={s.inputWrap}>
                      <GraduationCap className={s.inputIcon} />
                      <select
                        id="reg-program"
                        required
                        value={regProgramId}
                        onChange={(e) => setRegProgramId(e.target.value)}
                        className={s.inputText}
                      >
                        <option value="">Select program</option>
                        {programs.map((program) => (
                          <option key={program.id} value={program.id}>
                            {program.code} - {program.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className={s.twoColGrid}>
                  <div>
                    <label htmlFor="reg-year" className={s.label}>
                      Year Level
                    </label>
                    <div className={s.inputWrap}>
                      <CalendarDays className={s.inputIcon} />
                      <select
                        id="reg-year"
                        required
                        value={regYearLevel}
                        onChange={(e) => setRegYearLevel(e.target.value)}
                        className={s.inputText}
                      >
                        <option value="">Select year</option>
                        {[1, 2, 3, 4, 5].map((year) => (
                          <option key={year} value={year}>
                            Year {year}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reg-section" className={s.label}>
                      Section
                    </label>
                    <div className={s.inputWrap}>
                      <UsersRound className={s.inputIcon} />
                      <input
                        id="reg-section"
                        type="text"
                        required
                        maxLength={5}
                        pattern="[A-Za-z0-9]{1,5}"
                        value={regSection}
                        onChange={(e) => setRegSection(e.target.value)}
                        placeholder="e.g. A"
                        className={s.inputText}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-name" className={s.label}>
                    Full Name
                  </label>
                  <div className={s.inputWrap}>
                    <User className={s.inputIcon} />
                    <input
                      id="reg-name"
                      type="text"
                      required
                      maxLength={100}
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Juan Dela Cruz"
                      className={s.inputText}
                    />
                  </div>
                </div>

                <div className={s.twoColGrid}>
                  <div>
                    <label htmlFor="reg-pw" className={s.label}>
                      Password
                    </label>
                    <div className={s.inputWrap}>
                      <Lock className={s.inputIcon} />
                      <input
                        id="reg-pw"
                        type={showRegPw ? 'text' : 'password'}
                        required
                        value={regPw}
                        onChange={(e) => setRegPw(e.target.value)}
                        placeholder="Min 8 chars, letters + numbers"
                        autoComplete="new-password"
                        className={s.inputPasswordCompact}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPw((prev) => !prev)}
                        className={s.pwToggleCompact}
                        aria-label={showRegPw ? 'Hide password' : 'Show password'}
                      >
                        {showRegPw ? <EyeOff className={s.pwToggleIcon} /> : <Eye className={s.pwToggleIcon} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-confirm-pw" className={s.label}>
                      Confirm Password
                    </label>
                    <div className={s.inputWrap}>
                      <Lock className={s.inputIcon} />
                      <input
                        id="reg-confirm-pw"
                        type={showRegConfirmPw ? 'text' : 'password'}
                        required
                        value={regConfirmPw}
                        onChange={(e) => setRegConfirmPw(e.target.value)}
                        placeholder="Repeat password"
                        autoComplete="new-password"
                        className={s.inputPasswordCompact}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirmPw((prev) => !prev)}
                        className={s.pwToggleCompact}
                        aria-label={showRegConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showRegConfirmPw ? (
                          <EyeOff className={s.pwToggleIcon} />
                        ) : (
                          <Eye className={s.pwToggleIcon} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {regPw.length > 0 && (
                  <div className={s.strengthWrap}>
                    <div className={s.strengthHeader}>
                      <div className={s.strengthLabelGroup}>
                        <span className={s.strengthMuted}>Password strength:</span>
                        <span className={s.strengthValue}>{regStrength.label}</span>
                      </div>
                      {regConfirmPw.length > 0 && (
                        <span className={s.strengthMatch(regPw === regConfirmPw)}>
                          {regPw === regConfirmPw ? 'Passwords match' : 'Passwords do not match'}
                        </span>
                      )}
                    </div>
                    <div className={s.strengthBars}>
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={s.strengthBarStep(regStrength.score >= step, regStrength.color)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <label className={s.policyBox}>
                  <input
                    type="checkbox"
                    checked={regAgreed}
                    onChange={(e) => setRegAgreed(e.target.checked)}
                    className={s.policyCheckbox}
                  />
                  <span className={s.policyText}>
                    I agree to return all borrowed CCS laboratory equipment on or before the due date and in good working condition.
                  </span>
                </label>

                <button type="submit" disabled={busy} className={s.submitStudentBtn}>
                  <span>{busy ? 'Creating Account...' : 'Register & Enter Student Portal'}</span>
                  <ArrowRight className={s.submitIcon} />
                </button>

                <p className={s.switchText}>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('student-login');
                      setFeedback(null);
                    }}
                    className={s.switchBtn}
                  >
                    Sign in to Student Portal
                  </button>
                </p>
              </motion.form>
            )}

            {mode === 'admin-login' && needsFirstRunAdminSetup && (
              <motion.form
                key="admin-setup"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleFirstRunAdminSetup}
                className={s.formRegister}
              >
                <div>
                  <div className={s.formHeaderRow}>
                    <ShieldCheck className={s.formHeaderIcon} />
                    <h2 className={s.formTitle}>First-Run Custodian Setup</h2>
                  </div>
                  <p className={s.formSubtitle}>
                    No Lab Custodian account exists yet. Create the primary administrator credentials to manage LabVault.
                  </p>
                </div>

                <div className={s.twoColGrid}>
                  <div>
                    <label htmlFor="setup-admin-user" className={s.label}>
                      Admin Username
                    </label>
                    <div className={s.inputWrap}>
                      <User className={s.inputIcon} />
                      <input
                        id="setup-admin-user"
                        type="text"
                        required
                        value={setupUsername}
                        onChange={(e) => setSetupUsername(e.target.value)}
                        placeholder="custodian_admin"
                        className={s.inputAdminMono}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="setup-admin-title" className={s.label}>
                      Role / Title
                    </label>
                    <div className={s.inputWrap}>
                      <Briefcase className={s.inputIcon} />
                      <input
                        id="setup-admin-title"
                        type="text"
                        required
                        value={setupTitle}
                        onChange={(e) => setSetupTitle(e.target.value)}
                        placeholder="Lead Lab Custodian"
                        className={s.inputText}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="setup-admin-name" className={s.label}>
                    Custodian Full Name
                  </label>
                  <div className={s.inputWrap}>
                    <User className={s.inputIcon} />
                    <input
                      id="setup-admin-name"
                      type="text"
                      required
                      value={setupFullName}
                      onChange={(e) => setSetupFullName(e.target.value)}
                      placeholder="Engr. Marco Villanueva"
                      className={s.inputText}
                    />
                  </div>
                </div>

                <div className={s.twoColGrid}>
                  <div>
                    <label htmlFor="setup-admin-pw" className={s.label}>
                      Password
                    </label>
                    <div className={s.inputWrap}>
                      <Lock className={s.inputIcon} />
                      <input
                        id="setup-admin-pw"
                        type={showSetupPw ? 'text' : 'password'}
                        required
                        value={setupPw}
                        onChange={(e) => setSetupPw(e.target.value)}
                        placeholder="Min 8 chars, no spaces"
                        autoComplete="new-password"
                        className={s.inputAdminPassword}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSetupPw((prev) => !prev)}
                        className={s.pwToggleCompact}
                        aria-label={showSetupPw ? 'Hide password' : 'Show password'}
                      >
                        {showSetupPw ? <EyeOff className={s.pwToggleIcon} /> : <Eye className={s.pwToggleIcon} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="setup-admin-confirm" className={s.label}>
                      Confirm Password
                    </label>
                    <div className={s.inputWrap}>
                      <Lock className={s.inputIcon} />
                      <input
                        id="setup-admin-confirm"
                        type={showSetupConfirmPw ? 'text' : 'password'}
                        required
                        value={setupConfirmPw}
                        onChange={(e) => setSetupConfirmPw(e.target.value)}
                        placeholder="Repeat password"
                        autoComplete="new-password"
                        className={s.inputAdminPassword}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSetupConfirmPw((prev) => !prev)}
                        className={s.pwToggleCompact}
                        aria-label={showSetupConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showSetupConfirmPw ? (
                          <EyeOff className={s.pwToggleIcon} />
                        ) : (
                          <Eye className={s.pwToggleIcon} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {setupPw.length > 0 && (
                  <div className={s.strengthWrap}>
                    <div className={s.strengthHeader}>
                      <div className={s.strengthLabelGroup}>
                        <span className={s.strengthMuted}>Password strength:</span>
                        <span className={s.strengthValue}>{setupStrength.label}</span>
                      </div>
                      {setupConfirmPw.length > 0 && (
                        <span className={s.strengthMatch(setupPw === setupConfirmPw)}>
                          {setupPw === setupConfirmPw ? 'Passwords match' : 'Passwords do not match'}
                        </span>
                      )}
                    </div>
                    <div className={s.strengthBars}>
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={s.strengthBarStep(setupStrength.score >= step, setupStrength.color)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <button type="submit" disabled={busy} className={s.submitAdminBtn}>
                  <ShieldCheck className={s.submitIcon} />
                  <span>{busy ? 'Initializing Admin...' : 'Initialize Custodian Account'}</span>
                </button>
              </motion.form>
            )}

            {mode === 'admin-login' && !needsFirstRunAdminSetup && (
              <motion.form
                key="admin-login"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleAdminLogin}
                className={s.formLogin}
              >
                <div>
                  <div className={s.formHeaderRow}>
                    <ShieldCheck className={s.formHeaderIcon} />
                    <h2 className={s.formTitle}>Lab Administrator Console</h2>
                  </div>
                  <p className={s.formSubtitle}>
                    Sign in with your Lab Custodian username and password to manage borrow requests and lab inventory.
                  </p>
                </div>

                <div>
                  <label htmlFor="admin-username" className={s.label}>
                    Admin Username
                  </label>
                  <div className={s.inputWrap}>
                    <User className={s.inputIcon} />
                    <input
                      id="admin-username"
                      type="text"
                      required
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      placeholder="Username"
                      autoComplete="username"
                      className={s.inputAdminMono}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-password" className={s.label}>
                    Password
                  </label>
                  <div className={s.inputWrap}>
                    <Lock className={s.inputIcon} />
                    <input
                      id="admin-password"
                      type={showAdminPw ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter admin password"
                      autoComplete="current-password"
                      className={s.inputAdminPassword}
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPw((prev) => !prev)}
                      className={s.pwToggle}
                      aria-label={showAdminPw ? 'Hide password' : 'Show password'}
                    >
                      {showAdminPw ? <EyeOff className={s.pwToggleIcon} /> : <Eye className={s.pwToggleIcon} />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={busy} className={s.submitAdminBtn}>
                  <Lock className={s.submitIcon} />
                  <span>{busy ? 'Authenticating...' : 'Sign In to Admin Console'}</span>
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </section>
      </main>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        details={confirmState?.details}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
        busy={busy}
        onConfirm={() => void runConfirmed()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
