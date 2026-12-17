'use client';
import Link from 'next/link';
import Logo from './Logo';
import { href, isNigerianChannel } from '../lib/store';

export default function Card({ c, row, progress, onRemove }) {
  const isNg = isNigerianChannel(c);

  return (
    <div className={`group relative ${row ? 'w-44 shrink-0 snap-start sm:w-52' : 'w-full'}`}>
      <Link href={href(c)} className="block focus:outline-none">
        <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-panel shadow-md transition duration-200 group-hover:border-accent/70 group-hover:shadow-lg group-hover:shadow-black/50">
          <Logo src={c.logo} name={c.name} />

          {isNg && (
            <span className="absolute left-2 top-2 rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow">
              🇳🇬 Nigeria
            </span>
          )}

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-white shadow-lg">
              <svg viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 h-4 w-4">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </div>

          {typeof progress === 'number' && progress > 0 && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
              <div className="h-full bg-accent" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-white/90 group-hover:text-white">
          {c.name}
        </p>
      </Link>

      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove(c.id);
          }}
          aria-label={`Remove ${c.name} from favorites`}
          className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-black/75 px-2 py-1 text-[11px] font-medium text-white/90 backdrop-blur transition hover:bg-accent hover:text-white"
        >
          <span>Remove</span>
        </button>
      )}
    </div>
  );
}

export function SkeletonCard({ row }) {
  return (
    <div className={`${row ? 'w-44 shrink-0 sm:w-52' : 'w-full'} animate-pulse`}>
      <div className="aspect-video rounded-xl border border-line/60 bg-panel" />
      <div className="mt-2 h-3.5 w-4/5 rounded bg-panel" />
      <div className="mt-1.5 h-3.5 w-2/5 rounded bg-panel/70" />
    </div>
  );
}
