import Image from 'next/image';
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
            Hi, I&apos;m <span className="text-terminal-text font-semibold">{OWNER.name}</span>. I&apos;m a{' '}
            <span className="text-terminal-text font-semibold">Software Development Engineer</span> on the{' '}
            <span className="text-terminal-text font-semibold">Amazon S3</span> team at AWS in Seattle.
            I work on server access logging and how S3 finds and queues expired objects for deletion.
          </p>
          <p>
            I graduated from <span className="text-terminal-text font-semibold">UC San Diego</span> in
            December 2024 with a degree in Computer Science (Cum Laude, 3.94 GPA). Before AWS, I worked
            on Stream Connect at ServiceNow, where I built an AI agent to help customers troubleshoot
            their Kafka workloads.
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
            <Image
              width={224}
              height={224}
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
