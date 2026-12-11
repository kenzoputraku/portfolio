import SectionWrapper from '@/components/ui/SectionWrapper';
import { OWNER } from '@/lib/constants';

export default function About() {
  return (
    <SectionWrapper id="about">
      <h2 className="section-heading">about</h2>
      <div className="terminal-divider" />

      <div className="grid md:grid-cols-2 gap-10 items-center mt-8">
        {/* Text */}
        <div className="space-y-4 text-terminal-text/80 text-sm leading-relaxed">
          <p>
            Hi — I&apos;m <span className="text-terminal-text font-semibold">{OWNER.name}</span>, a
            Computer Science graduate from{' '}
            <span className="text-terminal-text font-semibold">UC San Diego</span> (Cum Laude,
            3.94 GPA, Dec 2024), currently working as an{' '}
            <span className="text-terminal-text font-semibold">Associate Software Engineer</span>{' '}
            at <span className="text-terminal-text font-semibold">ServiceNow</span>.
          </p>
          <p>
            My interests live at the intersection of{' '}
            <span className="text-terminal-text font-semibold">AI/ML applications</span> and{' '}
            <span className="text-terminal-text font-semibold">real-time data systems</span>. At
            ServiceNow I&apos;m building a Kafka AI Agent and Stream Connect features that bring
            event-driven infrastructure to non-technical users.
          </p>
          <p>
            I also love{' '}
            <span className="text-terminal-text font-semibold">iOS development</span> — from
            shipping Objective-C calendar integrations at Whova to building AI-powered nutrition
            apps in Swift. There&apos;s something satisfying about putting polished software
            directly in someone&apos;s hands.
          </p>
          <p>
            When I&apos;m not at the keyboard, I&apos;m probably training ML models, exploring
            low-level systems, or looking for the next interesting problem to solve.
          </p>

          <div className="pt-2 text-xs text-terminal-subtle space-y-1">
            <p>location: {OWNER.location}</p>
            <p>languages: English, Bahasa Indonesia</p>
          </div>
        </div>

        {/* Photo */}
        <div className="flex justify-center md:justify-end">
          <div
            className="relative w-48 h-48 md:w-56 md:h-56 rounded-2xl overflow-hidden border border-white/10"
          >
            <img
              src="/portfolio/profile.jpg"
              alt="Kenzo"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}
