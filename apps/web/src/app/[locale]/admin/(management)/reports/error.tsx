'use client';

import { AdminSectionError } from '@/components/layout/admin-section-states';
import { reportError } from '@/core/errors';

export default function SectionError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <AdminSectionError {...props} report={reportError} />;
}
