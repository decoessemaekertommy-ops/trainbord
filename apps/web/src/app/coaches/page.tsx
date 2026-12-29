import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { Coaches } from './view';

export const metadata: Metadata = pageMeta({ title: 'Voor coaches: al je klanten in één app', description: 'Plan trainingen, zie wie je nodig heeft en hou contact met je klanten. Met je eigen logo en kleur. Nu gratis te gebruiken.', path: '/coaches' });
export default function Page() { return <Coaches />; }
