import Image from 'next/image';
import SkillBadge from './SkillBadge';
import type { Experience } from '@/data/experience';

interface ExperienceCardProps {
  experience: Experience;
}

export default function ExperienceCard({ experience }: ExperienceCardProps) {
  const { role, organization, period, location, description, tags, photo } = experience;

  return (
    <div className="relative pl-8">
      <div className="timeline-line" />
      <div className="timeline-dot" />

      {photo && (
        <Image
          src={photo.src}
          alt={photo.alt}
          width={480}
          height={640}
          className="mx-auto mb-5 w-40 rounded-xl border border-white/15 sm:float-right sm:mb-2 sm:ml-7 md:w-48"
        />
      )}
      <div className="mb-1">
        <h3 className="text-terminal-text font-bold text-sm md:text-base">{role}</h3>
        <p className="text-terminal-text/80 text-xs md:text-sm">{organization}</p>
        <p className="text-terminal-subtle text-xs mt-0.5">{period}{location && ` · ${location}`}</p>
      </div>

      <ul className="mt-3 space-y-1.5">
        {description.map((bullet, i) => (
          <li key={i} className="text-terminal-text/70 text-xs leading-relaxed flex gap-2">
            <span className="w-1 h-1 rounded-full bg-terminal-green mt-1.5 flex-shrink-0" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {tags.map((tag) => (
          <SkillBadge key={tag} name={tag} />
        ))}
      </div>
      {photo && <div className="clear-both" />}
    </div>
  );
}
