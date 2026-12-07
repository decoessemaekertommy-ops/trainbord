'use client';
import { ProgramCatalogue } from '@/components/program-catalogue';
import { ProgramsView } from '@/components/programs-view';
import { useRole } from '@/lib/role';

// Coaches: their own programs (usually reached through the Library). Athletes: the catalogue to start one themselves.
export default function Page() {
  const role = useRole();
  if (!role) return <p className="text-muted">Loading…</p>;
  return role === 'athlete' ? <ProgramCatalogue /> : <ProgramsView />;
}
