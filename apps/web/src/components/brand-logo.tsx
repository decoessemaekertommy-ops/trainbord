// The mark at the top of the app: the company's own logo and name, with Trainbord small under it unless they show only
// their own name. Without an own look: Trainbord.
import { Logo } from '@/components/logo';
import type { CompanyBrand } from '@/lib/brand';

export function BrandLogo({ brand, word = true }: { brand: CompanyBrand | null; word?: boolean }) {
  if (!brand || (!brand.logo && !brand.accent && !brand.only)) return <Logo size={28} word={word} />;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {brand.logo
        // eslint-disable-next-line @next/next/no-img-element -- a small picture kept with the company
        ? <img src={brand.logo} alt="" className="h-9 w-auto max-w-[72px] shrink-0 rounded-md object-contain" />
        : brand.only ? <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-[28%] border border-gold/60 font-display text-[18px] leading-none text-gold">{brand.name.trim().charAt(0).toUpperCase()}</span>
        : <Logo size={28} word={false} />}
      {word && <span className="min-w-0 leading-none"><span className="block max-w-[150px] truncate pb-0.5 font-display text-[20px] tracking-[-0.01em]">{brand.name}</span>{!brand.only && <span className="mt-0.5 block text-[10.5px] text-muted">Trainbord</span>}</span>}
    </span>
  );
}
