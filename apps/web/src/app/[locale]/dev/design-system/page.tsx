import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Showcase } from './showcase';

export const metadata: Metadata = {
  title: 'Design system',
  robots: { index: false, follow: false },
};

/** Token + component gallery. Development only (404 in production builds). */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Showcase />;
}
