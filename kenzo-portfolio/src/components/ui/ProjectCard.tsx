'use client';
import { motion } from 'framer-motion';
import { FiGithub, FiExternalLink } from 'react-icons/fi';
import SkillBadge from './SkillBadge';
import type { Project } from '@/data/projects';

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const { title, description, tech, githubUrl, featured } = project;

  return (
    <motion.div
      className={`terminal-card flex flex-col gap-3 ${featured ? 'h-full' : ''}`}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-terminal-green font-bold text-sm md:text-base leading-tight">
          <span className="text-terminal-green/50 mr-1">./</span>
          {title}
        </h3>
        {githubUrl && (
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${title} on GitHub`}
            className="text-terminal-subtle hover:text-terminal-green transition-colors flex-shrink-0"
          >
            <FiGithub size={16} />
          </a>
        )}
      </div>

      {/* Description */}
      <p
        className={`text-terminal-text/70 text-xs leading-relaxed flex-1 ${
          featured ? '' : 'line-clamp-3'
        }`}
      >
        {description}
      </p>

      {/* Tech badges */}
      <div className="flex flex-wrap gap-1.5 mt-auto pt-2 border-t border-terminal-green/10">
        {tech.map((t) => (
          <SkillBadge key={t} name={t} />
        ))}
      </div>
    </motion.div>
  );
}
