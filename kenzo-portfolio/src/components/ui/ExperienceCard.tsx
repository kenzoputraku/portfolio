import SkillBadge from './SkillBadge';
import type { Experience } from '@/data/experience';

interface ExperienceCardProps {
  experience: Experience;
}

export default function ExperienceCard({ experience }: ExperienceCardProps) {
  const { role, organization, period, description, tags } = experience;

  return (
    <div className="relative pl-8">
      <div className="timeline-line" />
      <div className="timeline-dot" />

      <div className="mb-1">
        <h3 className="text-terminal-green font-bold text-sm md:text-base">{role}</h3>
        <p className="text-terminal-text/80 text-xs md:text-sm">{organization}</p>
        <p className="text-terminal-subtle text-xs font-mono mt-0.5">{period}</p>
      </div>

      <ul className="mt-3 space-y-1.5">
        {description.map((bullet, i) => (
          <li key={i} className="text-terminal-text/70 text-xs leading-relaxed flex gap-2">
            <span className="text-terminal-green/50 flex-shrink-0 mt-0.5">{'>'}</span>
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {tags.map((tag) => (
          <SkillBadge key={tag} name={tag} />
        ))}
      </div>
    </div>
  );
}
