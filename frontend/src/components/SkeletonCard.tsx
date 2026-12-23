import { motion } from 'framer-motion';

export function SkeletonCard() {
  return (
    <div className="relative bg-white rounded-xl overflow-hidden border border-beige/80 shadow-card">
      <motion.div
        aria-hidden="true"
        initial={{ x: '-100%' }}
        animate={{ x: '200%' }}
        transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0 z-10 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent -skew-x-12"
      />
      <div className="aspect-[4/3] bg-beige/65" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-24 bg-beige rounded" />
        <div className="h-5 w-3/4 bg-beige/90 rounded" />
        <div className="h-4 w-1/3 bg-beige rounded" />
        <div className="pt-2 flex gap-2">
          <div className="h-9 flex-1 bg-beige/80 rounded-lg" />
          <div className="h-9 flex-1 bg-beige/60 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
