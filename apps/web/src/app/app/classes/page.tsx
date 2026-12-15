'use client';
import { useT } from '@/lib/i18n';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Classes live in the calendar now. Links that still lead here (older messages and pushes) open the classes panel there.
export default function Page() {
  const tx = useT();
  const router = useRouter();
  useEffect(() => { router.replace(`/app/calendar?classes=1${location.hash ? `&class=${location.hash.replace('#c-', '')}` : ''}`); }, [router]);
  return <p className="text-muted">{tx('Opening your calendar…')}</p>;
}
