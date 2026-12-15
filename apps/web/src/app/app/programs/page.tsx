'use client';
import { useT } from '@/lib/i18n';
import { ProgramCatalogue } from '@/components/program-catalogue';
import { ProgramsView } from '@/components/programs-view';
import { useRole } from '@/lib/role';

// Coaches: their own programs (usually reached through the Library). Athletes: the catalogue to start one themselves.
export default function Page() {
  const tx = useT();
  const role = useRole();
  if (!role) return <p className="text-muted">{tx('Loading…')}</p>;
  return role === 'athlete' ? <ProgramCatalogue /> : <ProgramsView />;
}
