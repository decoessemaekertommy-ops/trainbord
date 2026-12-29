'use client';
import { useT } from '@/lib/i18n';
import { ProgramCatalogue } from '@/components/program-catalogue';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useRole } from '@/lib/role';

// Coaches: their programs are in the Library, so there is one screen for them. Athletes: the catalogue to start one themselves.
export default function Page() {
  const tx = useT();
  const role = useRole(), router = useRouter();
  useEffect(() => { if (role === 'coach') router.replace('/app/library?tab=programs'); }, [role, router]);
  if (role !== 'athlete') return <p className="text-muted">{tx('Loading…')}</p>;
  return <ProgramCatalogue />;
}
