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
            <span className="text-terminal-green/60 mr-2">{'>'}</span>
            Hi — I&apos;m <span className="text-terminal-green font-semibold">{OWNER.name}</span>, a
            Computer Science graduate from{' '}
            <span className="text-terminal-green font-semibold">UC San Diego</span> (Cum Laude,
            3.94 GPA, Dec 2024), currently working as an{' '}
            <span className="text-terminal-green font-semibold">Associate Software Engineer</span>{' '}
            at <span className="text-terminal-green font-semibold">ServiceNow</span>.
          </p>
          <p>
            <span className="text-terminal-green/60 mr-2">{'>'}</span>
            My interests live at the intersection of{' '}
            <span className="text-terminal-green font-semibold">AI/ML applications</span> and{' '}
            <span className="text-terminal-green font-semibold">real-time data systems</span>. At
            ServiceNow I&apos;m building a Kafka AI Agent and Stream Connect features that bring
            event-driven infrastructure to non-technical users.
          </p>
          <p>
            <span className="text-terminal-green/60 mr-2">{'>'}</span>
            I also love{' '}
            <span className="text-terminal-green font-semibold">iOS development</span> — from
            shipping Objective-C calendar integrations at Whova to building AI-powered nutrition
            apps in Swift. There&apos;s something satisfying about putting polished software
            directly in someone&apos;s hands.
          </p>
          <p>
            <span className="text-terminal-green/60 mr-2">{'>'}</span>
            When I&apos;m not at the keyboard, I&apos;m probably training ML models, exploring
            low-level systems, or looking for the next interesting problem to solve.
          </p>

          <div className="pt-2 font-mono text-xs text-terminal-subtle space-y-1">
            <p>
              <span className="text-terminal-green/40 mr-2">$</span>
              location: {OWNER.location}
            </p>
            <p>
              <span className="text-terminal-green/40 mr-2">$</span>
              languages: English, Bahasa Indonesia
            </p>
          </div>
        </div>

        {/* Photo placeholder */}
        <div className="flex justify-center md:justify-end">
          <div
            className="relative w-48 h-48 md:w-56 md:h-56 border-2 border-terminal-green/40 rounded-sm overflow-hidden"
            style={{ boxShadow: '0 0 30px rgba(0, 255, 65, 0.15)' }}
          >
            {/* Placeholder grid pattern */}
            <div className="w-full h-full bg-terminal-muted flex items-center justify-center">
              <div className="text-center">
                <div className="text-terminal-green/30 text-5xl mb-2">
                  {'{ }'}
                </div>
                <p className="text-terminal-subtle text-xs font-mono">photo.jpg</p>
              </div>
            </div>
            {/* Corner accent */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-terminal-green" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-terminal-green" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-terminal-green" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-terminal-green" />
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}
