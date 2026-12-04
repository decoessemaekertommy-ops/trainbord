'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ClassesView } from '@/components/classes-view';
import { useRole } from '@/lib/role';

// The coach's Classes page. Athletes book classes from a popup in their calendar; links that still lead here
// (older messages and pushes) open that popup.
export default function Page() {
  const role = useRole();
  const router = useRouter();
  useEffect(() => { if (role === 'athlete') router.replace('/app/calendar?classes=1'); }, [role, router]);
  return role === 'coach' ? <ClassesView /> : <p className="text-muted">Opening your calendar…</p>;
}
