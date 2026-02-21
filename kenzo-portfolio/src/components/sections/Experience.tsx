import SectionWrapper from '@/components/ui/SectionWrapper';
import ExperienceCard from '@/components/ui/ExperienceCard';
import { experiences } from '@/data/experience';

export default function Experience() {
  return (
    <SectionWrapper id="experience">
      <h2 className="section-heading">experience</h2>
      <div className="terminal-divider" />

      <div className="mt-8 space-y-10">
        {experiences.map((exp) => (
          <ExperienceCard key={exp.role} experience={exp} />
        ))}
      </div>
    </SectionWrapper>
  );
}
