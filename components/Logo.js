'use client';
import { useState } from 'react';
import Image from 'next/image';

export default function Logo({ src, name, className = '' }) {
  const [bad, setBad] = useState(!src);

  return bad ? (
    <span
      className={`grid h-full w-full place-items-center bg-gradient-to-br from-panel to-ink text-xl font-bold tracking-wide text-accent/90 ${className}`}
    >
      {(name || 'TV').slice(0, 2).toUpperCase()}
    </span>
  ) : (
    <Image
      src={src}
      alt={name || 'Channel logo'}
      width={200}
      height={112}
      loading="lazy"
      unoptimized
      onError={() => setBad(true)}
      className={`h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105 ${className}`}
    />
  );
}
