import { ReactNode, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '../utils/format';

interface HorizontalMarqueeSliderProps {
  children: ReactNode;
  speed?: number;
  ariaLabel?: string;
  className?: string;
}

/**
 * Seamless straight-line horizontal marquee slider supporting continuous auto-scroll,
 * cursor-steering on hover, and 1:1 pointer drag without obstructing clicks.
 */
export function HorizontalMarqueeSlider({
  children,
  speed = 0.65,
  ariaLabel = 'Horizontal scrolling showcase',
  className,
}: HorizontalMarqueeSliderProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const firstTrackRef = useRef<HTMLDivElement>(null);

  const posRef = useRef(0);
  const velocityRef = useRef(speed);
  const isDraggingRef = useRef(false);
  const didDragRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollRef = useRef(0);

  const wrapPosition = (value: number, loopWidth: number) => {
    if (loopWidth <= 0) return 0;
    let next = value % loopWidth;
    if (next < 0) next += loopWidth;
    return next;
  };

  useEffect(() => {
    velocityRef.current = prefersReducedMotion ? 0 : speed;
  }, [speed, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;

      const container = containerRef.current;
      const firstTrack = firstTrackRef.current;

      if (container && firstTrack && !isDraggingRef.current) {
        const loopWidth = firstTrack.offsetWidth;
        if (loopWidth > 0) {
          posRef.current = wrapPosition(
            posRef.current + velocityRef.current * dt,
            loopWidth
          );
          container.scrollLeft = posRef.current;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || isDraggingRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width) return;

    const normalizedX = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1 (left) to +1 (right)
    if (Math.abs(normalizedX) <= 0.22) {
      // Gentle readable pace when pointer rests near center
      velocityRef.current = speed * 0.25;
    } else if (normalizedX < 0) {
      const strength = (Math.abs(normalizedX) - 0.22) / 0.78;
      velocityRef.current = -speed * (1.2 + strength * 3.0);
    } else {
      const strength = (normalizedX - 0.22) / 0.78;
      velocityRef.current = speed * (1.2 + strength * 3.0);
    }
  };

  const handleMouseLeave = () => {
    if (prefersReducedMotion) return;
    velocityRef.current = speed;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !containerRef.current) return;
    isDraggingRef.current = true;
    didDragRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartScrollRef.current = posRef.current || containerRef.current.scrollLeft;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !containerRef.current) return;
    const delta = e.clientX - dragStartXRef.current;
    if (Math.abs(delta) > 6) {
      didDragRef.current = true;
    }
    const loopWidth = firstTrackRef.current?.offsetWidth || 0;
    const rawTarget = dragStartScrollRef.current - delta;
    posRef.current = loopWidth > 0 ? wrapPosition(rawTarget, loopWidth) : Math.max(0, rawTarget);
    containerRef.current.scrollLeft = posRef.current;
  };

  const endDrag = () => {
    isDraggingRef.current = false;
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      e.preventDefault();
      e.stopPropagation();
      didDragRef.current = false;
    }
  };

  const handleScrollSync = () => {
    if (!containerRef.current || isDraggingRef.current) return;
    const loopWidth = firstTrackRef.current?.offsetWidth || 0;
    if (loopWidth > 0 && prefersReducedMotion) {
      posRef.current = containerRef.current.scrollLeft;
    }
  };

  return (
    <div className={cn('relative group/marquee', className)}>
      <div
        ref={containerRef}
        role="region"
        aria-label={ariaLabel}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={handleClickCapture}
        onScroll={handleScrollSync}
        className="overflow-x-auto no-scrollbar select-none cursor-grab active:cursor-grabbing touch-pan-y"
      >
        <div className="flex flex-nowrap items-stretch w-max py-2">
          <div
            ref={firstTrackRef}
            className="flex flex-nowrap items-stretch gap-5 pr-5 shrink-0"
          >
            {children}
          </div>
          <div
            aria-hidden="true"
            className="flex flex-nowrap items-stretch gap-5 pr-5 shrink-0 [&_*]:pointer-events-auto"
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
