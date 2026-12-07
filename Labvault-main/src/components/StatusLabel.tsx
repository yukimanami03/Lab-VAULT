import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  ShieldAlert,
  Wrench,
  XCircle,
} from 'lucide-react';
import { statusLabelStyles as s } from '../styles/StatusLabel.styles';
import { EquipmentCondition, RequestStatus } from '../types/lab';

export function RequestStatusLabel({ status }: { status: RequestStatus }) {
  switch (status) {
    case 'Pending':
      return (
        <span className={s.requestPending}>
          <Clock className={s.icon} />
          <span>Pending</span>
        </span>
      );
    case 'Approved':
      return (
        <span className={s.requestApproved}>
          <CheckCircle2 className={s.icon} />
          <span>Approved</span>
        </span>
      );
    case 'Borrowed':
      return (
        <span className={s.requestBorrowed}>
          <PackageCheck className={s.icon} />
          <span>Borrowed</span>
        </span>
      );
    case 'Returned':
      return (
        <span className={s.requestReturned}>
          <CheckCircle2 className={s.icon} />
          <span>Returned</span>
        </span>
      );
    case 'Rejected':
      return (
        <span className={s.requestRejected}>
          <XCircle className={s.icon} />
          <span>Rejected</span>
        </span>
      );
    case 'Cancelled':
      return (
        <span className={s.requestCancelled}>
          <XCircle className={s.icon} />
          <span>Cancelled</span>
        </span>
      );
    case 'Overdue':
      return (
        <span className={s.requestOverdue}>
          <AlertOctagon className={s.icon} />
          <span>Overdue</span>
        </span>
      );
  }
}

export function ConditionLabel({ condition }: { condition: EquipmentCondition }) {
  switch (condition) {
    case 'Good':
      return (
        <span className={s.conditionGood}>
          <CheckCircle2 className={s.icon} />
          <span>Good</span>
        </span>
      );
    case 'Fair':
      return (
        <span className={s.conditionFair}>
          <CheckCircle2 className={s.icon} />
          <span>Fair</span>
        </span>
      );
    case 'Damaged':
      return (
        <span className={s.conditionDamaged}>
          <AlertTriangle className={s.icon} />
          <span>Damaged</span>
        </span>
      );
    case 'Under Repair':
      return (
        <span className={s.conditionUnderRepair}>
          <Wrench className={s.icon} />
          <span>Under Repair</span>
        </span>
      );
  }
}

export function AccountStatusLabel({ isBlocked }: { isBlocked: boolean }) {
  if (isBlocked) {
    return (
      <span className={s.accountBlocked}>
        <ShieldAlert className={s.icon} />
        <span>Blocked</span>
      </span>
    );
  }
  return (
    <span className={s.accountActive}>
      <CheckCircle2 className={s.icon} />
      <span>Active</span>
    </span>
  );
}
