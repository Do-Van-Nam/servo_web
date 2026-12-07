import { Injectable } from '@nestjs/common';
import { AppConfig } from '@/core/config/app-config';
import { MailService } from '@/core/mail/mail.service';
import { type StaffMailer } from '../application/ports';
import { type StaffMember } from '../domain/staff';

const ROLE_LABEL: Record<StaffMember['role'], { vi: string; en: string }> = {
  WAITER: { vi: 'Phục vụ', en: 'Waiter' },
  CHEF: { vi: 'Bếp', en: 'Chef' },
  MANAGER: { vi: 'Quản lý', en: 'Manager' },
  ADMIN: { vi: 'Quản trị', en: 'Admin' },
};

@Injectable()
export class MailStaffMailer implements StaffMailer {
  constructor(
    private readonly mail: MailService,
    private readonly config: AppConfig,
  ) {}

  sendInvite(staff: StaffMember, token: string): Promise<void> {
    const locale = staff.locale === 'en' ? 'en' : 'vi';
    const base = this.config.env.WEB_PUBLIC_URL.replace(/\/+$/, '');
    return this.mail.send({
      template: 'staff-invite',
      to: staff.email,
      locale,
      props: {
        name: staff.name,
        role: ROLE_LABEL[staff.role][locale],
        url: `${base}${locale === 'en' ? '/en' : ''}/reset-password?token=${token}&invite=1`,
      },
    });
  }
}
