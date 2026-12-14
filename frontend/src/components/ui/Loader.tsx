import type { CSSProperties } from 'react';

interface LoaderProps {
  label?: string;
  className?: string;
  size?: number;
}

export function Loader({ label, className = '', size }: LoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || 'Loading'}
      className={`inline-flex flex-col items-center justify-center gap-3 ${className}`}
    >
      <div
        className="three-body"
        style={size ? ({ '--uib-size': `${size}px` } as CSSProperties) : undefined}
        aria-hidden="true"
      >
        <div className="three-body__dot" />
        <div className="three-body__dot" />
        <div className="three-body__dot" />
      </div>
      {label ? <span className="sr-only">{label}</span> : null}
    </div>
  );
}
