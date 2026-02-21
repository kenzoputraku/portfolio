import SectionWrapper from '@/components/ui/SectionWrapper';
import SkillBadge from '@/components/ui/SkillBadge';

const COURSEWORK = [
  'Artificial Intelligence',
  'Machine Learning',
  'Recommender Systems',
  'Advanced Data Structures',
  'Object-Oriented Design',
  'Software Engineering',
  'Algorithms',
  'Operating Systems',
  'Database',
  'Computer Architecture',
  'Data Science',
  'Embedded System Design',
];

export default function Education() {
  return (
    <SectionWrapper id="education">
      <h2 className="section-heading">education</h2>
      <div className="terminal-divider" />

      <div className="mt-8 terminal-card max-w-2xl">
        {/* Header row */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2 mb-4">
          <div>
            <h3 className="text-terminal-green font-bold text-base md:text-lg">
              University of California, San Diego
            </h3>
            <p className="text-terminal-text/80 text-sm mt-0.5">
              Bachelor of Science in Computer Science
            </p>
            <span className="inline-block mt-1 px-2 py-0.5 text-xs font-mono border border-terminal-green/40 text-terminal-green/80 rounded-sm">
              Cum Laude
            </span>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-terminal-subtle text-xs font-mono">Sept 2021 – Dec 2024</p>
            <p className="text-terminal-green text-sm font-bold mt-0.5">GPA: 3.94 / 4.0</p>
          </div>
        </div>

        <div className="border-t border-terminal-green/10 pt-4">
          <p className="text-terminal-subtle text-xs font-mono mb-3 tracking-widest uppercase">
            relevant coursework
          </p>
          <div className="flex flex-wrap gap-2">
            {COURSEWORK.map((course) => (
              <SkillBadge key={course} name={course} />
            ))}
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}
