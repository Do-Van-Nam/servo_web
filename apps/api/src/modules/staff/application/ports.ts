import { type StaffMember } from '../domain/staff';

export interface StaffMailer {
  sendInvite(staff: StaffMember, token: string): Promise<void>;
}

export const STAFF_MAILER = Symbol('StaffMailer');
