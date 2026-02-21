'use client';
import { motion } from 'framer-motion';

interface SectionWrapperProps {
  id: string;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export default function SectionWrapper({
  id,
  children,
  className = '',
  delay = 0,
}: SectionWrapperProps) {
  return (
    <section id={id} className={`py-20 px-4 md:px-12 ${className}`}>
      <motion.div
        className="max-w-6xl mx-auto"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay, ease: 'easeOut' }}
        viewport={{ once: true, margin: '-80px' }}
      >
        {children}
      </motion.div>
    </section>
  );
}
