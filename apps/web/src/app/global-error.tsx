'use client';

import '@/styles/globals.css';
import { useEffect } from 'react';
import { reportError } from '@/core/errors/report-error';

/**
 * Last-resort boundary when the root layout itself fails. Messages are unavailable here,
 * so the copy is bilingual.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { digest: error.digest, scope: 'global' });
  }, [error]);
  return (
    <html lang="vi" data-theme="dark">
      <body>
        <main role="alert" className="flex min-h-dvh items-center justify-center p-6">
          <div className="flex max-w-form flex-col items-center gap-4 text-center">
            <h1 className="m-0 text-title">Đã có lỗi xảy ra · Something went wrong</h1>
            <button
              type="button"
              onClick={reset}
              className="focus-ring rounded-pill bg-inverse px-6.5 py-4 text-body font-bold text-on-inverse"
            >
              Thử lại · Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
