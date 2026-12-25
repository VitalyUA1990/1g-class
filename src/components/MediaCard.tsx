import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface MediaCardProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function MediaCard({ src, alt, fallbackTitle, className = '' }: MediaCardProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-blue-50 via-slate-50 to-amber-50 p-6 text-center text-slate-700 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="h-8 w-8 text-[#0057B7]" aria-hidden="true" />
        <span className="text-sm font-medium">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
