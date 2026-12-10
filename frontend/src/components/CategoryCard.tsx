import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Category } from '../types';

interface CategoryCardProps {
  category: Category;
  index?: number;
}

export function CategoryCard({ category, index = 0 }: CategoryCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.25) }}
    >
      <Link
        to={`/shop?category=${category.slug}`}
        className="group relative block rounded-xl overflow-hidden bg-chocolate aspect-[4/3] shadow-card hover:shadow-elevated transition-all duration-300"
      >
        <img
          src={category.image}
          alt={category.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 opacity-95"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-chocolate/90 via-chocolate/30 to-transparent transition-opacity duration-300" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold font-medium mb-1">
              Collection
            </p>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white group-hover:text-gold transition-colors">
              {category.name}
            </h3>
            <p className="text-xs text-beige/80 mt-1 line-clamp-1">{category.tagline}</p>
          </div>
          <span className="w-9 h-9 rounded-full bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 group-hover:bg-gold group-hover:border-gold group-hover:text-chocolate transition-all duration-300">
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
