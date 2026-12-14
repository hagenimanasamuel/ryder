import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../BrandLogo.tsx';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Deliberately plain auth frame, modelled on the Inzu account screens:
 * one centred card, one primary action and nothing competing with the form.
 */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative flex min-h-[100svh] flex-col items-center justify-center bg-[#fafafa] px-4 py-14 sm:py-16">
      <Link to="/" className="mb-8 inline-flex items-center" aria-label="Ryder home">
        <BrandLogo variant="transparent" size="header" />
      </Link>

      <div className="w-full max-w-[26rem]">
        <h1 className="text-[1.85rem] font-semibold leading-[1.15] tracking-[-0.04em] text-ink">
          {title}
        </h1>
        {subtitle ? <p className="mt-2 text-sm leading-relaxed text-ink/55">{subtitle}</p> : null}

        <div className="mt-7">{children}</div>

        {footer ? (
          <div className="mt-7 border-t border-black/[0.06] pt-5 text-center text-sm text-ink/55">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
