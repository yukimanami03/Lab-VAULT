import {
  AdminAccount,
  BorrowRequest,
  Equipment,
  EquipmentCondition,
  RequestStatus,
  StudentAccount,
  TransactionLog,
  WaitlistEntry,
} from '../types/lab';

interface ApiError {
  error?: string;
  message?: string;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T & ApiError;
}

export async function apiRequest<T>(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {}
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  const body = options.body;
  const isFormData = body instanceof FormData;
  let requestBody: BodyInit | undefined;
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: requestBody,
    });
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: {
        error: error instanceof Error ? error.message : 'The API could not be reached.',
      } as T & ApiError,
    };
  }
  let data = {} as T & ApiError;
  try {
    data = (await response.json()) as T & ApiError;
  } catch {
    data = {} as T & ApiError;
  }
  if (!data.error && data.message) data.error = data.message;
  return { ok: response.ok, status: response.status, data };
}

export async function fetchAll<T>(url: string, token: string): Promise<T[]> {
  const separator = url.includes('?') ? '&' : '?';
  const first = await apiRequest<{ items?: T[]; pagination?: { totalPages?: number } }>(
    `${url}${separator}page=1&limit=100`,
    { token }
  );
  if (!first.ok) throw new Error(first.data.error || `Could not load ${url}`);
  const items = Array.isArray(first.data.items) ? first.data.items : [];
  const totalPages = Math.max(1, Number(first.data.pagination?.totalPages) || 1);
  for (let page = 2; page <= totalPages; page += 1) {
    const next = await apiRequest<{ items?: T[] }>(
      `${url}${separator}page=${page}&limit=100`,
      { token }
    );
    if (!next.ok) throw new Error(next.data.error || `Could not load ${url}`);
    items.push(...(Array.isArray(next.data.items) ? next.data.items : []));
  }
  return items;
}

export interface BackendUser {
  role?: 'student' | 'admin';
  studentId?: string;
  adminId?: string | number;
  fullName: string;
  courseLabel?: string;
  positionTitle?: string;
  username?: string;
  blockReason?: string | null;
  isBlocked?: boolean;
}

export interface BackendEquipment {
  id: string | number;
  assetCode: string;
  name: string;
  category: { name: string };
  specs?: string[];
  totalUnits: number;
  availableUnits: number;
  condition: { name: EquipmentCondition };
  location: string;
  imageUrl?: string | null;
}

export interface BackendRequest {
  id: string | number;
  studentId: string;
  studentName?: string;
  equipment: { id: string | number; name: string; category?: { name: string } };
  quantity: number;
  borrowDate: string;
  dueDate: string;
  purpose: string;
  status: RequestStatus;
  requestedAt: string;
  reviewedAt?: string | null;
  borrowedAt?: string | null;
  returnedAt?: string | null;
  returnCondition?: EquipmentCondition | null;
  adminNote?: string | null;
}

export function mapStudent(user: BackendUser): StudentAccount {
  const studentId = user.studentId || '';
  return {
    id: studentId,
    ownerUid: studentId,
    studentId,
    fullName: user.fullName,
    courseYear: user.courseLabel || '',
    isBlocked: Boolean(user.isBlocked || user.blockReason),
    blockedReason: user.blockReason || undefined,
    registeredAt: '',
  };
}

export function mapAdmin(user: BackendUser): AdminAccount {
  const id = String(user.adminId ?? '');
  return {
    id,
    uid: id,
    email: '',
    username: user.username || '',
    fullName: user.fullName,
    title: user.positionTitle || '',
  };
}

export function mapEquipment(item: BackendEquipment): Equipment {
  return {
    id: String(item.id),
    assetCode: item.assetCode,
    name: item.name,
    category: item.category.name,
    specs: Array.isArray(item.specs) ? item.specs.join(' · ') : '',
    totalQuantity: Number(item.totalUnits),
    availableQuantity: Number(item.availableUnits),
    condition: item.condition.name,
    location: item.location,
    imageUrl: item.imageUrl || undefined,
    updatedAt: '',
  };
}

export function mapRequest(item: BackendRequest, today: string): BorrowRequest {
  return {
    id: String(item.id),
    ownerUid: item.studentId,
    studentId: item.studentId,
    studentName: item.studentName || '',
    equipmentId: String(item.equipment.id),
    equipmentName: item.equipment.name,
    equipmentCategory: item.equipment.category?.name || '',
    quantity: Number(item.quantity),
    borrowDate: item.borrowDate,
    returnDate: item.dueDate,
    purpose: item.purpose,
    status: item.status,
    createdAt: item.requestedAt || today,
    approvedAt: item.reviewedAt || undefined,
    borrowedAt: item.borrowedAt || undefined,
    returnedAt: item.returnedAt || undefined,
    returnCondition: item.returnCondition || undefined,
    adminNote: item.adminNote || undefined,
  };
}

export function mapWaitlist(item: {
  id: string | number;
  equipment: { id: string | number; name: string };
  joinedAt: string;
  position: number;
  notifiedAt?: string | null;
  isAvailableNow: boolean;
}, studentId: string): WaitlistEntry {
  return {
    id: String(item.id),
    ownerUid: studentId,
    equipmentId: String(item.equipment.id),
    equipmentName: item.equipment.name,
    studentId,
    studentName: '',
    joinedAt: item.joinedAt,
    status: item.notifiedAt ? 'Notified' : 'Waiting',
    position: Number(item.position),
    isAvailableNow: Boolean(item.isAvailableNow),
  };
}

const AUDIT_ACTIONS: Record<string, TransactionLog['action']> = {
  SUBMIT_REQUEST: 'REQUEST_SUBMITTED',
  APPROVE_REQUEST: 'REQUEST_APPROVED',
  REJECT_REQUEST: 'REQUEST_REJECTED',
  MARK_BORROWED: 'MARKED_BORROWED',
  MARK_RETURNED: 'MARKED_RETURNED',
  OVERDUE_SCAN: 'OVERDUE_DETECTED',
  JOIN_WAITLIST: 'WAITLIST_JOINED',
  CREATE_EQUIPMENT: 'EQUIPMENT_ADDED',
  EDIT_EQUIPMENT: 'EQUIPMENT_UPDATED',
  DELETE_EQUIPMENT: 'EQUIPMENT_DELETED',
  BLOCK_STUDENT: 'STUDENT_BLOCKED',
  UNBLOCK_STUDENT: 'STUDENT_UNBLOCKED',
  DELETE_STUDENT: 'STUDENT_DELETED',
};

export function mapAudit(item: {
  id: string | number;
  admin?: { username?: string; fullName?: string } | null;
  action: string;
  details: string;
  createdAt: string;
  entityType?: string;
  entityId?: string | number;
}): TransactionLog {
  return {
    id: String(item.id),
    ownerUid: '',
    timestamp: item.createdAt,
    actor: item.admin?.fullName || item.admin?.username || 'System',
    action: AUDIT_ACTIONS[item.action] || 'CUSTODIAN_UPDATED',
    summary: item.details || item.action,
  };
}
