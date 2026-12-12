'use client';
import { motion } from 'framer-motion';
import SectionWrapper from '@/components/ui/SectionWrapper';
import SkillBadge from '@/components/ui/SkillBadge';
import { skillGroups } from '@/data/skills';

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Skills() {
  return (
    <SectionWrapper id="skills">
      <h2 className="section-heading">skills</h2>
      <div className="terminal-divider" />

      <motion.div
        className="mt-8 grid gap-6 md:grid-cols-3"
        variants={containerVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
      >
        {skillGroups.map((group) => (
          <motion.div key={group.category} className="terminal-card" variants={itemVariants}>
            <p className="text-teal-200 text-xs font-mono font-semibold tracking-widest uppercase mb-4">
              <span className="mr-1" aria-hidden="true">{'>'}</span>
              {group.category}
            </p>
            <div className="flex flex-wrap gap-2">
              {group.items.map((skill) => (
                <SkillBadge key={skill} name={skill} />
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}
