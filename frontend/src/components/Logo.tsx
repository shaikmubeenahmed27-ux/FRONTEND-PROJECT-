import { Link } from 'react-router-dom';
import { cn } from '../utils/format';

interface LogoProps {
  variant?: 'dark' | 'light';
  className?: string;
  showTagline?: boolean;
}

export function Logo({ variant = 'dark', className, showTagline = false }: LogoProps) {
  const isLight = variant === 'light';

  return (
    <Link
      to="/"
      className={cn('inline-flex items-center gap-3 group focus:outline-none', className)}
      aria-label="MSP FURNITURES Home"
    >
      <div
        className={cn(
          'shrink-0 transition-transform duration-300 group-hover:scale-105',
          isLight && 'rounded-xl bg-cream px-3 py-1.5 border border-gold/35 shadow-sm'
        )}
      >
        <img
          src="/images/msp-logo.png"
          alt="MSP FURNITURES Logo"
          className={cn(
            'w-auto object-contain mix-blend-multiply',
            isLight ? 'h-10 sm:h-11' : 'h-11 sm:h-12'
          )}
        />
      </div>

      <div
        className={cn(
          'flex flex-col leading-none',
          !isLight && 'border-l border-beige pl-3'
        )}
      >
        <span
          className={cn(
            'font-serif text-sm sm:text-base font-semibold tracking-[0.16em] uppercase',
            isLight ? 'text-cream' : 'text-chocolate'
          )}
        >
          {isLight ? (
            <>
              MSP <span className="text-gold font-normal">FURNITURES</span>
            </>
          ) : (
            <span className="text-walnut">FURNITURES</span>
          )}
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[10px] tracking-[0.18em] uppercase mt-1 font-sans',
              isLight ? 'text-beige/75' : 'text-walnut/75'
            )}
          >
            Crafting Comfort
          </span>
        )}
      </div>
    </Link>
  );
}
