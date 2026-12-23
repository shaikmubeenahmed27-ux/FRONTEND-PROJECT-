import { Link } from 'react-router-dom';
import { cn } from '../utils/format';

interface LogoProps {
  variant?: 'dark' | 'light';
  size?: 'default' | 'lg';
  className?: string;
  showTagline?: boolean;
}

export function Logo({
  variant = 'dark',
  size = 'default',
  className,
  showTagline = false,
}: LogoProps) {
  const isLight = variant === 'light';
  const isLg = size === 'lg';

  return (
    <Link
      to="/"
      className={cn(
        'inline-flex items-center group focus:outline-none',
        isLg ? 'gap-4' : 'gap-3',
        className
      )}
      aria-label="MSP FURNITURES Home"
    >
      {/* Architectural timber roof & pillar emblem */}
      <div className="shrink-0 transition-transform duration-300 group-hover:scale-105">
        <svg
          width="46"
          height="42"
          viewBox="0 0 56 50"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className={isLg ? 'w-14 h-12 sm:w-16 sm:h-14' : 'w-10 h-9 sm:w-11 sm:h-10'}
        >
          {/* Roof pitch */}
          <path
            d="M4 24L28 6L52 24"
            stroke={isLight ? '#E2B46A' : '#967848'}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 22L28 9.5L45 22"
            stroke={isLight ? '#C99549' : '#B39360'}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Left & right structural beams */}
          <path
            d="M13 23V43H22.5V26.5H31.5V43H43V23"
            stroke={isLight ? '#E2B46A' : '#5B3826'}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Doorway accent notch */}
          <path
            d="M25.5 31.5V43"
            stroke={isLight ? '#F5DFB8' : '#B39360'}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Base sill */}
          <path
            d="M6 43H50"
            stroke={isLight ? '#E2B46A' : '#5B3826'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-serif font-semibold uppercase leading-none',
            isLg
              ? 'text-3xl sm:text-[2.15rem] tracking-[0.08em]'
              : 'text-xl sm:text-2xl tracking-[0.06em]',
            isLight ? 'text-[#E3B469]' : 'text-chocolate'
          )}
        >
          MSP
        </span>
        <span
          className={cn(
            'font-serif font-medium uppercase leading-none',
            isLg
              ? 'text-sm sm:text-[15px] tracking-[0.28em] mt-1.5'
              : 'text-[11px] sm:text-xs tracking-[0.26em] mt-1',
            isLight ? 'text-[#F5EFE6]' : 'text-walnut'
          )}
        >
          FURNITURES
        </span>
        {showTagline && (
          <span
            className={cn(
              'tracking-[0.04em] font-sans',
              isLg ? 'text-xs sm:text-[13px] mt-2.5 leading-snug' : 'text-[11px] mt-2',
              isLight ? 'text-beige/80' : 'text-walnut/80'
            )}
          >
            Crafting Comfort, Building Homes
          </span>
        )}
      </div>
    </Link>
  );
}
