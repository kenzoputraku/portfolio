'use client';
import { motion } from 'framer-motion';
import ParticleBackground from '@/components/ui/ParticleBackground';
import GlitchText from '@/components/ui/GlitchText';
import TypingAnimation from '@/components/ui/TypingAnimation';
import { OWNER, TYPING_STRINGS } from '@/lib/constants';

export default function Hero() {
  const handleScroll = (href: string) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-4 overflow-hidden">
      <ParticleBackground />

      {/* Subtle vignette overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-terminal-bg/30 via-transparent to-terminal-bg pointer-events-none z-[1]" />

      <motion.div
        className="relative z-10 text-center max-w-3xl"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        {/* Dreamy prompt */}
        <motion.p
          className="text-terminal-green/60 text-xs md:text-sm font-mono tracking-widest mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <span className="text-terminal-green mr-2">✦</span>hello
        </motion.p>

        {/* Name with shimmer */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <GlitchText
            text={OWNER.name}
            className="text-5xl md:text-7xl lg:text-8xl font-bold text-terminal-green text-glow tracking-tight font-dream"
          />
        </motion.div>

        {/* Typing animation for roles */}
        <motion.div
          className="mt-4 text-terminal-text/80 text-base md:text-xl min-h-[2rem]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <TypingAnimation
            strings={TYPING_STRINGS}
            prefix="~ "
            className="text-terminal-text/80"
          />
        </motion.div>

        {/* Tagline */}
        <motion.p
          className="mt-6 text-terminal-subtle text-xs md:text-sm font-mono max-w-xl mx-auto leading-relaxed"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <span className="text-terminal-green/50">✦ </span>
          {OWNER.location} — building at the intersection of systems, security, and machine learning
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
        >
          <button
            onClick={() => handleScroll('#projects')}
            className="btn-terminal"
          >
            <span className="text-terminal-green/50 mr-1">✦</span>
            view projects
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
        transition={{ delay: 1.6 }}
      >
        <span className="text-terminal-subtle text-xs font-mono tracking-widest">scroll</span>
        <motion.div
          className="w-px h-8 bg-gradient-to-b from-terminal-green/50 to-transparent"
          animate={{ scaleY: [1, 0.3, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>
    </section>
  );
}
