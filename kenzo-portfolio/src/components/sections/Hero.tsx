'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GlitchText from '@/components/ui/GlitchText';
import TypingAnimation from '@/components/ui/TypingAnimation';
import { OWNER, TYPING_STRINGS } from '@/lib/constants';

const CTA_OPTIONS = [
  { label: 'view projects', href: '#projects' },
  { label: 'view experience', href: '#experience' },
  { label: 'view education', href: '#education' },
];

export default function Hero() {
  const [ctaIndex, setCtaIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCtaIndex((i) => (i + 1) % CTA_OPTIONS.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  const handleScroll = (href: string) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const currentCta = CTA_OPTIONS[ctaIndex];

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-4 overflow-hidden">
      {/* Subtle vignette overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-terminal-bg/30 via-transparent to-terminal-bg pointer-events-none z-[1]" />

      <motion.div
        className="relative z-10 text-center max-w-3xl"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        {/* Name */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          <GlitchText
            text={OWNER.name}
            className="text-5xl md:text-7xl lg:text-8xl font-bold text-terminal-text tracking-tight"
          />
        </motion.div>

        {/* Typing animation for roles */}
        <motion.div
          className="mt-4 text-terminal-subtle text-base md:text-xl min-h-[2rem]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <TypingAnimation
            strings={TYPING_STRINGS}
            prefix=""
            className="text-terminal-subtle"
          />
        </motion.div>

        {/* Tagline */}
        <motion.p
          className="mt-6 text-terminal-subtle text-sm md:text-base max-w-xl mx-auto leading-relaxed"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          {OWNER.location} — building at the intersection of systems, security, and machine learning
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
        >
          {/* Cycling primary button */}
          <button
            onClick={() => handleScroll(currentCta.href)}
            className="btn-terminal min-w-[168px] justify-center overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={ctaIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {currentCta.label}
              </motion.span>
            </AnimatePresence>
          </button>

          <button
            onClick={() => handleScroll('#contact')}
            className="btn-terminal-ghost"
          >
            contact me
          </button>
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
      >
        <span className="text-terminal-subtle text-xs tracking-widest">scroll</span>
        <motion.div
          className="w-px h-8 bg-gradient-to-b from-terminal-subtle/50 to-transparent"
          animate={{ scaleY: [1, 0.3, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>
    </section>
  );
}
