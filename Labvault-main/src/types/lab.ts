export type UserRole = 'student' | 'admin';

export type EquipmentCondition = 'Good' | 'Fair' | 'Damaged' | 'Under Repair';

export type EquipmentCategory = string;

export type RequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Borrowed'
  | 'Returned'
  | 'Rejected'
  | 'Cancelled'
  | 'Overdue';

export interface StudentAccount {
  id: string;
  ownerUid: string;
  studentId: string;
  fullName: string;
  courseYear: string;
  email?: string;
  isBlocked: boolean;
  blockedReason?: string;
  registeredAt: string;
}

export interface AdminAccount {
  id: string;
  uid: string;
  email: string;
  username: string;
  fullName: string;
  title: string;
}

export type AuthSession =
  | { role: 'student'; studentId: string; uid: string }
  | { role: 'admin'; username: string; uid: string }
  | null;

export interface Equipment {
  id: string;
  assetCode: string;
  name: string;
  category: EquipmentCategory;
  specs: string;
  totalQuantity: number;
  availableQuantity: number;
  condition: EquipmentCondition;
  location: string;
  imageUrl?: string;
  updatedAt: string;
}

export interface BorrowRequest {
  id: string;
  ownerUid: string;
  studentId: string;
  studentName: string;
  equipmentId: string;
  equipmentName: string;
  equipmentCategory: EquipmentCategory;
  quantity: number;
  borrowDate: string;
  returnDate: string;
  purpose: string;
  status: RequestStatus;
  createdAt: string;
  approvedAt?: string;
  borrowedAt?: string;
  returnedAt?: string;
  returnCondition?: EquipmentCondition;
  adminNote?: string;
}

export interface WaitlistEntry {
  id: string;
  ownerUid: string;
  equipmentId: string;
  equipmentName: string;
  studentId: string;
  studentName: string;
  requestedQty?: number;
  preferredBorrowDate?: string;
  preferredReturnDate?: string;
  purpose?: string;
  joinedAt: string;
  status: 'Waiting' | 'Notified';
  position?: number;
  isAvailableNow?: boolean;
}

export interface TransactionLog {
  id: string;
  ownerUid: string;
  timestamp: string;
  actor: string;
  action:
    | 'REQUEST_SUBMITTED'
    | 'REQUEST_APPROVED'
    | 'REQUEST_REJECTED'
    | 'MARKED_BORROWED'
    | 'MARKED_RETURNED'
    | 'OVERDUE_DETECTED'
    | 'WAITLIST_JOINED'
    | 'EQUIPMENT_ADDED'
    | 'EQUIPMENT_UPDATED'
    | 'EQUIPMENT_DELETED'
    | 'STUDENT_BLOCKED'
    | 'STUDENT_UNBLOCKED'
    | 'STUDENT_DELETED'
    | 'CUSTODIAN_UPDATED';
  summary: string;
  equipmentName?: string;
  studentId?: string;
  statusAfter?: RequestStatus;
}
