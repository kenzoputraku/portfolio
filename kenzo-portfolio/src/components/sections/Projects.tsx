'use client';
import { motion } from 'framer-motion';
import SectionWrapper from '@/components/ui/SectionWrapper';
import ProjectCard from '@/components/ui/ProjectCard';
import { projects } from '@/data/projects';

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Projects() {
  const featured = projects.filter((p) => p.featured);
  const secondary = projects.filter((p) => !p.featured);

  return (
    <SectionWrapper id="projects">
      <h2 className="section-heading">projects</h2>
      <div className="terminal-divider" />

      {/* Featured projects */}
      <motion.div
        className="mt-8 grid gap-5 md:grid-cols-3"
        variants={containerVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
      >
        {featured.map((project) => (
          <motion.div key={project.title} variants={itemVariants} className="flex">
            <ProjectCard project={project} />
          </motion.div>
        ))}
      </motion.div>

      {/* Secondary projects */}
      <div className="mt-4">
        <p className="text-terminal-subtle text-xs font-mono tracking-widest mb-4">
          <span className="text-terminal-green/40 mr-1">{'>'}</span>
          additional projects
        </p>
        <motion.div
          className="grid gap-4 md:grid-cols-3"
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
        >
          {secondary.map((project) => (
            <motion.div key={project.title} variants={itemVariants}>
              <ProjectCard project={project} />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </SectionWrapper>
  );
}
