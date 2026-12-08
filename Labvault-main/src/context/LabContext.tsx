import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { formatISODate } from '../data/seedData';
import {
  apiRequest,
  BackendEquipment,
  BackendRequest,
  BackendUser,
  fetchAll,
  mapAdmin,
  mapAudit,
  mapEquipment,
  mapRequest,
  mapStudent,
  mapWaitlist,
} from '../api/labvaultApi';
import {
  AdminAccount,
  BorrowRequest,
  Equipment,
  EquipmentCategory,
  EquipmentCondition,
  StudentAccount,
  TransactionLog,
  UserRole,
  WaitlistEntry,
} from '../types/lab';
import {
  validateAssetCode,
  validateFullName,
  validateMeaningfulText,
  validatePassword,
  validateRoleTitle,
  validateStudentId,
  validateUsername,
} from '../utils/validation';

export interface AppNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface AuthStatusInfo {
  adminInitialized: boolean;
  envPasscodeActive: boolean;
  databaseMode: 'mysql' | 'mariadb' | 'local';
}

export interface ProgramOption {
  id: number;
  code: string;
  name: string;
}

interface ActionResult {
  ok: boolean;
  message: string;
}

async function getCategoryId(categoryName: string, token: string): Promise<number> {
  const res = await apiRequest<{ items: { id: number; name: string }[] }>('/api/lookups/categories', {
    token,
  });
  if (!res.ok) throw new Error(res.data.error || 'Could not load equipment categories.');
  const category = res.data.items?.find(
    (item) => item.name.toLowerCase() === categoryName.trim().toLowerCase()
  );
  if (!category) throw new Error(`The backend has no equipment category named "${categoryName}".`);
  return category.id;
}

async function equipmentFormData(payload: {
  assetCode: string;
  name: string;
  categoryId: number;
  specs: string;
  totalUnits: number;
  conditionId: number;
  storageLocation: string;
  imageUrl?: string;
}): Promise<FormData> {
  const form = new FormData();
  form.set('assetCode', payload.assetCode);
  form.set('name', payload.name);
  form.set('categoryId', String(payload.categoryId));
  form.set('specifications', payload.specs);
  form.set('totalUnits', String(payload.totalUnits));
  form.set('conditionId', String(payload.conditionId));
  form.set('storageLocation', payload.storageLocation);
  if (payload.imageUrl?.startsWith('data:image/')) {
    const image = await fetch(payload.imageUrl);
    if (!image.ok) throw new Error('Could not read the selected equipment photo.');
    form.set('photo', await image.blob(), 'equipment-photo');
  } else if (payload.imageUrl) {
    form.set('imageUrl', payload.imageUrl);
  }
  return form;
}

function getConditionId(condition: EquipmentCondition): number {
  const ids: Record<EquipmentCondition, number> = {
    Good: 1,
    Fair: 2,
    Damaged: 3,
    'Under Repair': 4,
  };
  return ids[condition];
}

interface LabContextValue {
  todayStr: string;
  authReady: boolean;
  authStatus: AuthStatusInfo;
  programs: ProgramOption[];
  categories: string[];
  portalMode: UserRole | null;
  currentStudent: StudentAccount | null;
  currentAdmin: AdminAccount | null;
  students: StudentAccount[];
  equipment: Equipment[];
  requests: BorrowRequest[];
  waitlist: WaitlistEntry[];
  logs: TransactionLog[];
  overdueAutoCount: number;
  notifications: AppNotification[];

  notify: (type: AppNotification['type'], message: string) => void;
  dismissNotification: (id: string) => void;
  refreshAuthStatus: () => Promise<void>;
  loginStudent: (studentId: string, password: string) => Promise<ActionResult>;
  registerStudent: (payload: {
    studentId: string;
    fullName: string;
    programId: number;
    yearLevel: number;
    section: string;
    password: string;
  }) => Promise<ActionResult>;
  loginAdmin: (username: string, password: string) => Promise<ActionResult>;
  setupAdmin: (payload: {
    username: string;
    fullName: string;
    title: string;
    password: string;
  }) => Promise<ActionResult>;
  logout: () => Promise<void>;

  submitBorrowRequest: (payload: {
    equipmentId: string;
    quantity: number;
    borrowDate: string;
    returnDate: string;
    purpose: string;
  }) => Promise<ActionResult>;
  cancelPendingRequest: (requestId: string) => Promise<ActionResult>;
  joinWaitlist: (payload: { equipmentId: string }) => Promise<ActionResult>;
  leaveWaitlist: (waitlistId: string) => Promise<ActionResult>;

  approveRequest: (requestId: string) => Promise<ActionResult>;
  rejectRequest: (requestId: string, adminNote?: string) => Promise<ActionResult>;
  markAsBorrowed: (requestId: string) => Promise<ActionResult>;
  markAsReturned: (
    requestId: string,
    returnCondition: EquipmentCondition,
    adminNote?: string
  ) => Promise<ActionResult>;
  addEquipment: (payload: {
    assetCode: string;
    name: string;
    category: EquipmentCategory;
    specs: string;
    totalQuantity: number;
    condition: EquipmentCondition;
    location: string;
    imageUrl?: string;
  }) => Promise<ActionResult>;
  editEquipment: (
    equipmentId: string,
    payload: {
      assetCode: string;
      name: string;
      category: EquipmentCategory;
      specs: string;
      totalQuantity: number;
      condition: EquipmentCondition;
      location: string;
      imageUrl?: string;
    }
  ) => Promise<ActionResult>;
  deleteEquipment: (equipmentId: string) => Promise<ActionResult>;
  toggleBlockStudent: (studentId: string, reason?: string) => Promise<ActionResult>;
  deleteStudent: (studentId: string) => Promise<ActionResult>;
  updateAdminProfile: (payload: {
    fullName: string;
    title: string;
    username: string;
  }) => Promise<ActionResult>;
  updateAdminCredentials: (payload: {
    currentPassword: string;
    newUsername: string;
    newPassword: string;
  }) => Promise<ActionResult>;
  runOverdueDetection: () => Promise<ActionResult & { count: number }>;
}

const AUTH_TOKEN_STORAGE_KEY = 'labvault-auth-token';

const LabContext = createContext<LabContextValue | null>(null);

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [todayStr, setTodayStr] = useState(() => formatISODate(new Date()));
  const [authReady, setAuthReady] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo>({
    adminInitialized: true,
    envPasscodeActive: false,
    databaseMode: 'mysql',
  });
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [portalMode, setPortalMode] = useState<UserRole | null>(null);

  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);
  const [currentStudent, setCurrentStudent] = useState<StudentAccount | null>(null);
  const [students, setStudents] = useState<StudentAccount[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [logs, setLogs] = useState<TransactionLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((type: AppNotification['type'], message: string) => {
    const id = `notif-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    setNotifications((prev) => [{ id, type, message }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const updateSessionToken = useCallback((token: string | null) => {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
    setAuthToken(token);
  }, []);

  const clearSessionState = useCallback(() => {
    updateSessionToken(null);
    setPortalMode(null);
    setCurrentAdmin(null);
    setCurrentStudent(null);
    setStudents([]);
    setEquipment([]);
    setRequests([]);
    setWaitlist([]);
    setLogs([]);
    setCategories([]);
  }, [updateSessionToken]);

  const refreshAuthStatus = useCallback(async () => {
    const [statusRes, programsRes] = await Promise.all([
      apiRequest<AuthStatusInfo>('/api/auth/status'),
      apiRequest<{ items: ProgramOption[] }>('/api/lookups/programs'),
    ]);
    if (statusRes.ok) {
      setAuthStatus({
        adminInitialized: Boolean(statusRes.data.adminInitialized),
        envPasscodeActive: Boolean(statusRes.data.envPasscodeActive),
        databaseMode: statusRes.data.databaseMode === 'mariadb' ? 'mariadb' : 'mysql',
      });
    } else {
      notify('error', statusRes.data.error || 'Could not connect to the LabVault API.');
    }
    if (programsRes.ok) {
      setPrograms(programsRes.data.items || []);
    } else {
      notify('error', programsRes.data.error || 'Could not load student registration programs.');
    }
  }, [notify]);

  const fetchStateWithToken = useCallback(
    async (token: string) => {
      try {
        const userRes = await apiRequest<{ user: BackendUser }>('/api/auth/me', { token });
        if (!userRes.ok || !userRes.data.user) {
          if (userRes.status === 401) clearSessionState();
          return false;
        }
        const today = formatISODate(new Date());
        const user = userRes.data.user;
        if (user.role !== 'admin' && user.role !== 'student') {
          notify('error', 'The API returned an account with an unknown role.');
          return false;
        }
        setTodayStr(today);
        if (user.role === 'admin') {
          const [
            equipmentRows,
            requestRows,
            studentRows,
            auditRows,
            dashboardRes,
            categoriesRes,
          ] = await Promise.all([
            fetchAll<BackendEquipment>('/api/admin/equipment', token),
            fetchAll<BackendRequest>('/api/admin/requests', token),
            fetchAll<BackendUser>('/api/admin/students', token),
            fetchAll<Parameters<typeof mapAudit>[0]>('/api/admin/audit', token),
            apiRequest<{
              waitlistDemand: {
                equipmentId: string | number;
                equipmentName: string;
                studentIds: string[];
              }[];
              waitlistEntries: {
                id: string | number;
                equipmentId: string | number;
                equipmentName: string;
                studentId: string;
                studentName: string;
                joinedAt: string;
                notifiedAt: string | null;
              }[];
            }>('/api/admin/dashboard', { token }),
            apiRequest<{ items: { id: number; name: string }[] }>('/api/lookups/categories', { token }),
          ]);
          if (!dashboardRes.ok) {
            throw new Error(dashboardRes.data.error || 'Could not load the admin dashboard.');
          }
          if (!categoriesRes.ok) {
            throw new Error(categoriesRes.data.error || 'Could not load equipment categories.');
          }
          setCategories(categoriesRes.data.items.map((category) => category.name));
          setPortalMode('admin');
          setCurrentAdmin(mapAdmin(user));
          setCurrentStudent(null);
          setStudents(studentRows.map(mapStudent));
          setEquipment(equipmentRows.map(mapEquipment));
          setRequests(requestRows.map((request) => mapRequest(request, today)));
          const queuePositions = new Map<string, number>();
          setWaitlist(
            dashboardRes.data.waitlistEntries.map((entry) => {
              const equipmentId = String(entry.equipmentId);
              const position = (queuePositions.get(equipmentId) ?? 0) + 1;
              queuePositions.set(equipmentId, position);
              const isAvailableNow = entry.notifiedAt !== null;
              return {
                id: String(entry.id),
                ownerUid: entry.studentId,
                equipmentId,
                equipmentName: entry.equipmentName,
                studentId: entry.studentId,
                studentName: entry.studentName,
                joinedAt: entry.joinedAt,
                status: isAvailableNow ? 'Notified' : 'Waiting',
                position,
                isAvailableNow,
              };
            })
          );
          setLogs(auditRows.map(mapAudit));
        } else {
          setCategories([]);
          const student = mapStudent(user);
          const [equipmentRows, requestRows, waitlistRows] = await Promise.all([
            fetchAll<BackendEquipment>('/api/catalog', token),
            fetchAll<BackendRequest>('/api/requests', token),
            apiRequest<{ items: Parameters<typeof mapWaitlist>[0][] }>('/api/waitlist', { token }),
          ]);
          if (!waitlistRows.ok) throw new Error(waitlistRows.data.error || 'Could not load the waitlist.');
          setPortalMode('student');
          setCurrentStudent(student);
          setCurrentAdmin(null);
          setStudents([]);
          setEquipment(equipmentRows.map(mapEquipment));
          setRequests(
            requestRows.map((request) => ({
              ...mapRequest(request, today),
              studentName: student.fullName,
            }))
          );
          setWaitlist(waitlistRows.data.items.map((entry) => mapWaitlist(entry, student.studentId)));
          setLogs([]);
        }
        return true;
      } catch (error) {
        notify(
          'error',
          `Could not load LabVault data: ${error instanceof Error ? error.message : 'Unknown API error.'}`
        );
        return false;
      }
    },
    [clearSessionState, notify]
  );

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        await refreshAuthStatus();
        const savedToken = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
        if (savedToken) {
          updateSessionToken(savedToken);
          await fetchStateWithToken(savedToken);
        }
      } finally {
        if (active) setAuthReady(true);
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, [fetchStateWithToken, refreshAuthStatus, updateSessionToken]);

  const refreshState = useCallback(async () => {
    if (!authToken) return false;
    return fetchStateWithToken(authToken);
  }, [authToken, fetchStateWithToken]);

  useEffect(() => {
    if (!authToken) return;
    const timer = window.setInterval(() => {
      void fetchStateWithToken(authToken);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authToken, fetchStateWithToken]);

  const overdueAutoCount = useMemo(
    () =>
      requests.filter(
        (r) => r.status === 'Overdue' || (r.status === 'Borrowed' && r.returnDate < todayStr)
      ).length,
    [requests, todayStr]
  );

  const loginStudent = useCallback(
    async (studentId: string, password: string): Promise<ActionResult> => {
      const cleanId = studentId.trim();
      if (!cleanId || /\s/.test(cleanId)) {
        return { ok: false, message: 'Enter a valid Student ID without spaces.' };
      }
      if (!password || password.trim().length === 0 || /\s/.test(password)) {
        return { ok: false, message: 'Password cannot be empty or contain spaces.' };
      }

      const res = await apiRequest<{ token: string; user: BackendUser }>(
        '/api/auth/student/login',
        {
          method: 'POST',
          body: { studentId: cleanId, password },
        }
      );
      if (!res.ok || !res.data.token || !res.data.user) {
        return { ok: false, message: res.data.error || 'Invalid Student ID or password.' };
      }

      const student = mapStudent(res.data.user);
      updateSessionToken(res.data.token);
      setCurrentStudent(student);
      setPortalMode('student');
      if (!(await fetchStateWithToken(res.data.token))) {
        clearSessionState();
        return { ok: false, message: 'Signed in, but the student portal data could not be loaded.' };
      }
      return { ok: true, message: `Welcome back, ${student.fullName}!` };
    },
    [clearSessionState, fetchStateWithToken, updateSessionToken]
  );

  const registerStudent = useCallback(
    async (payload: {
      studentId: string;
      fullName: string;
      programId: number;
      yearLevel: number;
      section: string;
      password: string;
    }): Promise<ActionResult> => {
      const idCheck = validateStudentId(payload.studentId);
      if (!idCheck.valid) {
        return { ok: false, message: idCheck.message || 'Invalid Student ID.' };
      }
      if (!Number.isInteger(payload.programId) || payload.programId <= 0) {
        return { ok: false, message: 'Select a valid program.' };
      }
      if (!Number.isInteger(payload.yearLevel) || payload.yearLevel < 1 || payload.yearLevel > 5) {
        return { ok: false, message: 'Select a valid year level.' };
      }
      if (!/^[A-Za-z0-9]{1,5}$/.test(payload.section.trim())) {
        return { ok: false, message: 'Section may only contain letters and numbers.' };
      }
      const nameCheck = validateFullName(payload.fullName);
      if (!nameCheck.valid) {
        return { ok: false, message: nameCheck.message || 'Invalid Full Name.' };
      }
      const pwCheck = validatePassword(payload.password);
      if (!pwCheck.valid) {
        return { ok: false, message: pwCheck.message || 'Invalid password.' };
      }

      const res = await apiRequest<{ token: string; user: BackendUser }>(
        '/api/auth/student/register',
        {
          method: 'POST',
          body: {
            studentId: payload.studentId.trim(),
            fullName: payload.fullName.trim().replace(/\s+/g, ' '),
            programId: payload.programId,
            yearLevel: payload.yearLevel,
            section: payload.section.trim().toUpperCase(),
            password: payload.password,
            confirmPassword: payload.password,
            agreedTerms: true,
          },
        }
      );
      if (!res.ok || !res.data.token || !res.data.user) {
        return { ok: false, message: res.data.error || 'Student registration failed.' };
      }

      const student = mapStudent(res.data.user);
      updateSessionToken(res.data.token);
      setCurrentStudent(student);
      setPortalMode('student');
      if (!(await fetchStateWithToken(res.data.token))) {
        clearSessionState();
        return { ok: false, message: 'Account created, but the student portal data could not be loaded.' };
      }
      return { ok: true, message: 'Student account registered! Welcome to LabVault.' };
    },
    [clearSessionState, fetchStateWithToken, updateSessionToken]
  );

  const loginAdmin = useCallback(
    async (username: string, password: string): Promise<ActionResult> => {
      const cleanUsername = username.trim().toLowerCase();
      const userCheck = validateUsername(cleanUsername);
      if (!userCheck.valid) {
        return { ok: false, message: userCheck.message || 'Enter a valid admin username.' };
      }
      if (!password || password.trim().length === 0 || /\s/.test(password)) {
        return { ok: false, message: 'Password cannot be empty or contain spaces.' };
      }

      const res = await apiRequest<{ token: string; user: BackendUser }>(
        '/api/auth/admin/login',
        {
          method: 'POST',
          body: { username: cleanUsername, password },
        }
      );
      if (!res.ok || !res.data.token || !res.data.user) {
        return { ok: false, message: res.data.error || 'Invalid admin credentials.' };
      }

      const admin = mapAdmin(res.data.user);
      updateSessionToken(res.data.token);
      setCurrentAdmin(admin);
      setPortalMode('admin');
      if (!(await fetchStateWithToken(res.data.token))) {
        clearSessionState();
        return { ok: false, message: 'Signed in, but the admin portal data could not be loaded.' };
      }
      await refreshAuthStatus();
      return { ok: true, message: 'Signed in to Admin Console.' };
    },
    [clearSessionState, fetchStateWithToken, refreshAuthStatus, updateSessionToken]
  );

  const setupAdmin = useCallback(
    async (payload: {
      username: string;
      fullName: string;
      title: string;
      password: string;
    }): Promise<ActionResult> => {
      const uCheck = validateUsername(payload.username);
      if (!uCheck.valid) {
        return { ok: false, message: uCheck.message || 'Invalid admin username.' };
      }
      const nameCheck = validateFullName(payload.fullName, 'Custodian Full Name');
      if (!nameCheck.valid) {
        return { ok: false, message: nameCheck.message || 'Invalid full name.' };
      }
      const titleCheck = validateRoleTitle(payload.title);
      if (!titleCheck.valid) {
        return { ok: false, message: titleCheck.message || 'Invalid title.' };
      }
      const pwCheck = validatePassword(payload.password);
      if (!pwCheck.valid) {
        return { ok: false, message: pwCheck.message || 'Invalid password.' };
      }

      const res = await apiRequest<{ token: string; user: BackendUser }>(
        '/api/auth/setup-admin',
        {
          method: 'POST',
          body: {
            username: payload.username.trim().toLowerCase(),
            fullName: payload.fullName.trim().replace(/\s+/g, ' '),
            title: payload.title.trim().replace(/\s+/g, ' '),
            password: payload.password,
          },
        }
      );
      if (!res.ok || !res.data.token || !res.data.user) {
        return { ok: false, message: res.data.error || 'Failed to initialize admin account.' };
      }

      const admin = mapAdmin(res.data.user);
      updateSessionToken(res.data.token);
      setCurrentAdmin(admin);
      setPortalMode('admin');
      if (!(await fetchStateWithToken(res.data.token))) {
        clearSessionState();
        return { ok: false, message: 'Admin account created, but the admin portal data could not be loaded.' };
      }
      await refreshAuthStatus();
      return { ok: true, message: 'Lab Custodian account initialized! Signed in to Admin Console.' };
    },
    [clearSessionState, fetchStateWithToken, refreshAuthStatus, updateSessionToken]
  );

  const logout = useCallback(async () => {
    clearSessionState();
    await refreshAuthStatus();
    notify('info', 'Signed out of LabVault.');
  }, [clearSessionState, notify, refreshAuthStatus]);

  const submitBorrowRequest = useCallback(
    async (payload: {
      equipmentId: string;
      quantity: number;
      borrowDate: string;
      returnDate: string;
      purpose: string;
    }): Promise<ActionResult> => {
      if (!authToken || !currentStudent) {
        return { ok: false, message: 'You must be signed in as a student.' };
      }
      if (currentStudent.isBlocked) {
        return {
          ok: false,
          message:
            currentStudent.blockedReason ||
            'Your borrowing privileges are currently blocked due to an overdue item.',
        };
      }
      const purposeCheck = validateMeaningfulText(payload.purpose, 'Borrow Purpose', 5, 255);
      if (!purposeCheck.valid) {
        return { ok: false, message: purposeCheck.message || 'Please state a valid coursework or lab purpose.' };
      }

      const res = await apiRequest('/api/requests', {
        method: 'POST',
        token: authToken,
        body: {
          equipmentId: Number(payload.equipmentId),
          quantity: payload.quantity,
          borrowDate: payload.borrowDate,
          dueDate: payload.returnDate,
          purpose: payload.purpose,
        },
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to submit borrow request.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Borrow request submitted for admin review.' };
    },
    [authToken, currentStudent, refreshState]
  );

  const cancelPendingRequest = useCallback(
    async (requestId: string): Promise<ActionResult> => {
      if (!authToken || !currentStudent) {
        return { ok: false, message: 'Student session required.' };
      }
      const res = await apiRequest(`/api/requests/${encodeURIComponent(requestId)}/cancel`, {
        method: 'PATCH',
        token: authToken,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to cancel request.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `Request ${requestId} cancelled.` };
    },
    [authToken, currentStudent, refreshState]
  );

  const joinWaitlist = useCallback(
    async (payload: {
      equipmentId: string;
    }): Promise<ActionResult> => {
      if (!authToken || !currentStudent) {
        return { ok: false, message: 'Student session required.' };
      }

      const res = await apiRequest('/api/waitlist', {
        method: 'POST',
        token: authToken,
        body: { equipmentId: Number(payload.equipmentId) },
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to join waitlist.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Added to waitlist.' };
    },
    [authToken, currentStudent, refreshState]
  );

  const leaveWaitlist = useCallback(
    async (waitlistId: string): Promise<ActionResult> => {
      if (!authToken || !currentStudent) {
        return { ok: false, message: 'Student session required.' };
      }
      const entry = waitlist.find((item) => item.id === waitlistId);
      if (!entry) return { ok: false, message: 'Waitlist entry was not found. Refresh and try again.' };
      const res = await apiRequest(`/api/waitlist/${encodeURIComponent(entry.equipmentId)}`, {
        method: 'DELETE',
        token: authToken,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to leave waitlist.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Removed from waitlist.' };
    },
    [authToken, currentStudent, refreshState, waitlist]
  );

  const approveRequest = useCallback(
    async (requestId: string): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const res = await apiRequest(`/api/admin/requests/${encodeURIComponent(requestId)}/approve`, {
        method: 'PATCH',
        token: authToken,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to approve borrow request.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `Request ${requestId} approved.` };
    },
    [authToken, currentAdmin, refreshState]
  );

  const rejectRequest = useCallback(
    async (requestId: string, adminNote?: string): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const noteCheck = validateMeaningfulText(adminNote ?? '', 'Rejection reason', 4, 200);
      if (!noteCheck.valid) {
        return { ok: false, message: noteCheck.message || 'Provide a valid reason for rejection.' };
      }
      const res = await apiRequest(`/api/admin/requests/${encodeURIComponent(requestId)}/reject`, {
        method: 'PATCH',
        token: authToken,
        body: { reason: adminNote },
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to reject request.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `Request ${requestId} rejected.` };
    },
    [authToken, currentAdmin, refreshState]
  );

  const markAsBorrowed = useCallback(
    async (requestId: string): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const res = await apiRequest(`/api/admin/requests/${encodeURIComponent(requestId)}/borrowed`, {
        method: 'PATCH',
        token: authToken,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to mark as Borrowed.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `${requestId} marked as Borrowed.` };
    },
    [authToken, currentAdmin, refreshState]
  );

  const markAsReturned = useCallback(
    async (
      requestId: string,
      returnCondition: EquipmentCondition,
      adminNote?: string
    ): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const conditionId: Record<EquipmentCondition, number> = {
        Good: 1,
        Fair: 2,
        Damaged: 3,
        'Under Repair': 4,
      };
      const res = await apiRequest(`/api/admin/requests/${encodeURIComponent(requestId)}/returned`, {
        method: 'PATCH',
        token: authToken,
        body: { conditionId: conditionId[returnCondition], adminNote },
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to mark as Returned.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `${requestId} marked as Returned.` };
    },
    [authToken, currentAdmin, refreshState]
  );

  const addEquipment = useCallback(
    async (payload: {
      assetCode: string;
      name: string;
      category: EquipmentCategory;
      specs: string;
      totalQuantity: number;
      condition: EquipmentCondition;
      location: string;
      imageUrl?: string;
    }): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const codeCheck = validateAssetCode(payload.assetCode);
      if (!codeCheck.valid) return { ok: false, message: codeCheck.message || 'Invalid Asset Code.' };
      const catCheck = validateMeaningfulText(payload.category, 'Category', 2, 80);
      if (!catCheck.valid) return { ok: false, message: catCheck.message || 'Invalid Equipment Category.' };
      const nameCheck = validateMeaningfulText(payload.name, 'Equipment Name', 3, 120);
      if (!nameCheck.valid) return { ok: false, message: nameCheck.message || 'Invalid Equipment Name.' };
      const specsCheck = validateMeaningfulText(payload.specs, 'Specifications', 4, 500);
      if (!specsCheck.valid) return { ok: false, message: specsCheck.message || 'Invalid Specifications.' };
      const locCheck = validateMeaningfulText(payload.location, 'Storage Location', 3, 120);
      if (!locCheck.valid) return { ok: false, message: locCheck.message || 'Invalid Storage Location.' };

      let form: FormData;
      try {
        form = await equipmentFormData({
          assetCode: payload.assetCode,
          name: payload.name,
          categoryId: await getCategoryId(payload.category, authToken),
          specs: payload.specs,
          totalUnits: payload.totalQuantity,
          conditionId: getConditionId(payload.condition),
          storageLocation: payload.location,
          imageUrl: payload.imageUrl,
        });
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'Could not prepare equipment details.',
        };
      }

      const res = await apiRequest('/api/admin/equipment', {
        method: 'POST',
        token: authToken,
        body: form,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to add equipment.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `${payload.name} added to inventory.` };
    },
    [authToken, currentAdmin, refreshState]
  );

  const editEquipment = useCallback(
    async (
      equipmentId: string,
      payload: {
        assetCode: string;
        name: string;
        category: EquipmentCategory;
        specs: string;
        totalQuantity: number;
        condition: EquipmentCondition;
        location: string;
        imageUrl?: string;
      }
    ): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const catCheck = validateMeaningfulText(payload.category, 'Category', 2, 80);
      if (!catCheck.valid) return { ok: false, message: catCheck.message || 'Invalid Equipment Category.' };
      const nameCheck = validateMeaningfulText(payload.name, 'Equipment Name', 3, 120);
      if (!nameCheck.valid) return { ok: false, message: nameCheck.message || 'Invalid Equipment Name.' };
      let form: FormData;
      try {
        form = await equipmentFormData({
          assetCode: payload.assetCode,
          name: payload.name,
          categoryId: await getCategoryId(payload.category, authToken),
          specs: payload.specs,
          totalUnits: payload.totalQuantity,
          conditionId: getConditionId(payload.condition),
          storageLocation: payload.location,
          imageUrl: payload.imageUrl,
        });
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'Could not prepare equipment details.',
        };
      }

      const res = await apiRequest(`/api/admin/equipment/${encodeURIComponent(equipmentId)}`, {
        method: 'PUT',
        token: authToken,
        body: form,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to update equipment.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || `${payload.name} updated.` };
    },
    [authToken, currentAdmin, refreshState]
  );

  const deleteEquipment = useCallback(
    async (equipmentId: string): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const res = await apiRequest(`/api/admin/equipment/${encodeURIComponent(equipmentId)}`, {
        method: 'DELETE',
        token: authToken,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to delete equipment.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Equipment removed from inventory.' };
    },
    [authToken, currentAdmin, refreshState]
  );

  const toggleBlockStudent = useCallback(
    async (studentId: string, reason?: string): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const student = students.find((item) => item.studentId === studentId);
      if (!student) return { ok: false, message: 'Student was not found. Refresh and try again.' };
      const action = student.isBlocked ? 'unblock' : 'block';
      const res = await apiRequest(
        `/api/admin/students/${encodeURIComponent(studentId)}/${action}`,
        {
          method: 'POST',
          token: authToken,
          body: action === 'block' ? { reason } : undefined,
        }
      );
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to update student status.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Student status updated.' };
    },
    [authToken, currentAdmin, refreshState, students]
  );

  const deleteStudent = useCallback(
    async (studentId: string): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const res = await apiRequest(`/api/admin/students/${encodeURIComponent(studentId)}`, {
        method: 'DELETE',
        token: authToken,
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to delete student.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Student removed from roster.' };
    },
    [authToken, currentAdmin, refreshState]
  );

  const updateAdminProfile = useCallback(
    async (payload: {
      fullName: string;
      title: string;
      username: string;
    }): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      const nameCheck = validateFullName(payload.fullName, 'Custodian Full Name');
      if (!nameCheck.valid) {
        return { ok: false, message: nameCheck.message || 'Invalid custodian full name.' };
      }
      const titleCheck = validateRoleTitle(payload.title);
      if (!titleCheck.valid) {
        return { ok: false, message: titleCheck.message || 'Invalid custodian role title.' };
      }
      const usernameCheck = validateUsername(payload.username);
      if (!usernameCheck.valid) {
        return { ok: false, message: usernameCheck.message || 'Invalid custodian username.' };
      }

      const res = await apiRequest('/api/admin/settings/profile', {
        method: 'PUT',
        token: authToken,
        body: {
          fullName: payload.fullName,
          positionTitle: payload.title,
          username: payload.username,
        },
      });
      if (!res.ok) {
        return { ok: false, message: res.data.error || 'Failed to update custodian profile.' };
      }
      await refreshState();
      return { ok: true, message: res.data.message || 'Laboratory custodian profile updated.' };
    },
    [authToken, currentAdmin, refreshState]
  );

  const updateAdminCredentials = useCallback(
    async (payload: {
      currentPassword: string;
      newUsername: string;
      newPassword: string;
    }): Promise<ActionResult> => {
      if (!authToken || !currentAdmin) {
        return { ok: false, message: 'Admin authentication required.' };
      }
      if (!payload.currentPassword || payload.currentPassword.trim().length === 0 || /\s/.test(payload.currentPassword)) {
        return { ok: false, message: 'Current password cannot be empty or contain spaces.' };
      }
      const uCheck = validateUsername(payload.newUsername);
      if (!uCheck.valid) {
        return { ok: false, message: uCheck.message || 'Invalid new username.' };
      }
      const pwCheck = validatePassword(payload.newPassword);
      if (!pwCheck.valid) {
        return { ok: false, message: pwCheck.message || 'Invalid new password.' };
      }

      const profileRes = await apiRequest<{ profile: BackendUser }>('/api/admin/settings/profile', {
        method: 'PUT',
        token: authToken,
        body: {
          fullName: currentAdmin.fullName,
          positionTitle: currentAdmin.title,
          username: payload.newUsername.trim().toLowerCase(),
        },
      });
      if (!profileRes.ok) {
        return { ok: false, message: profileRes.data.error || 'Failed to update admin username.' };
      }
      setCurrentAdmin(mapAdmin(profileRes.data.profile));

      const passwordRes = await apiRequest('/api/admin/settings/password', {
        method: 'PUT',
        token: authToken,
        body: {
          currentPassword: payload.currentPassword,
          newPassword: payload.newPassword,
          confirmPassword: payload.newPassword,
        },
      });
      if (!passwordRes.ok) {
        await fetchStateWithToken(authToken);
        return {
          ok: false,
          message: `Username was updated, but the password was not: ${passwordRes.data.error || 'request failed'}`,
        };
      }
      await fetchStateWithToken(authToken);
      return {
        ok: true,
        message: 'Admin login credentials updated successfully.',
      };
    },
    [authToken, currentAdmin, fetchStateWithToken]
  );

  const runOverdueDetection = useCallback(async (): Promise<ActionResult & { count: number }> => {
    if (!authToken || !currentAdmin) {
      return { ok: false, message: 'Admin authentication required.', count: 0 };
    }
    const res = await apiRequest<{ overdueRequests?: number }>('/api/admin/overdue/scan', {
      method: 'POST',
      token: authToken,
      body: { autoBlock: true },
    });
    if (!res.ok) {
      return { ok: false, message: res.data.error || 'Failed to run overdue scan.', count: 0 };
    }
    await refreshState();
    const count = Number(res.data.overdueRequests ?? 0);
    return { ok: true, message: 'Overdue scan completed.', count };
  }, [authToken, currentAdmin, refreshState]);

  const value: LabContextValue = {
    todayStr,
    authReady,
    authStatus,
    programs,
    categories,
    portalMode,
    currentStudent,
    currentAdmin,
    students,
    equipment,
    requests,
    waitlist,
    logs,
    overdueAutoCount,
    notifications,
    notify,
    dismissNotification,
    refreshAuthStatus,
    loginStudent,
    registerStudent,
    loginAdmin,
    setupAdmin,
    logout,
    submitBorrowRequest,
    cancelPendingRequest,
    joinWaitlist,
    leaveWaitlist,
    approveRequest,
    rejectRequest,
    markAsBorrowed,
    markAsReturned,
    addEquipment,
    editEquipment,
    deleteEquipment,
    toggleBlockStudent,
    deleteStudent,
    updateAdminProfile,
    updateAdminCredentials,
    runOverdueDetection,
  };

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab() {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error('useLab must be used inside LabProvider');
  }
  return ctx;
}
