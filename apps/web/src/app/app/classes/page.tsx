'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Classes live in the calendar now. Links that still lead here (older messages and pushes) open the classes panel there.
export default function Page() {
  const router = useRouter();
  useEffect(() => { router.replace(`/app/calendar?classes=1${location.hash ? `&class=${location.hash.replace('#c-', '')}` : ''}`); }, [router]);
  return <p className="text-muted">Opening your calendar…</p>;
}
