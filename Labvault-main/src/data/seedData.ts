export const EQUIPMENT_CATEGORIES = ['Microcontrollers', 'Networking', 'Audio / Visual'];

export function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, amount: number): string {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return formatISODate(result);
}

export function getDaysOverdue(dueDate: string, today: string): number {
  const [dueYear, dueMonth, dueDay] = dueDate.split('-').map(Number);
  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number);
  const due = Date.UTC(dueYear, dueMonth - 1, dueDay);
  const current = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.max(0, Math.floor((current - due) / 86_400_000));
}
