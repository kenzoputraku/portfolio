import { FiGithub, FiLinkedin, FiMail } from 'react-icons/fi';
import SectionWrapper from '@/components/ui/SectionWrapper';
import { OWNER } from '@/lib/constants';

const links = [
  {
    icon: FiMail,
    label: 'email',
    value: OWNER.email,
    href: `mailto:${OWNER.email}`,
  },
  {
    icon: FiGithub,
    label: 'github',
    value: 'github.com/kenzoputraku',
    href: OWNER.github,
  },
  {
    icon: FiLinkedin,
    label: 'linkedin',
    value: 'linkedin.com/in/kenzo-ku',
    href: OWNER.linkedin,
  },
];

export default function Contact() {
  return (
    <SectionWrapper id="contact">
      <h2 className="section-heading">contact</h2>
      <div className="terminal-divider" />

      <div className="mt-8 max-w-xl">
        <p className="text-terminal-text/70 text-sm leading-relaxed mb-8">
          <span className="text-terminal-green/60 mr-2">{'>'}</span>
          I&apos;m always open to new opportunities, collaborations, and conversations. Feel free to
          reach out through any of the channels below.
        </p>

        <div className="space-y-4">
          {links.map(({ icon: Icon, label, value, href }) => (
            <a
              key={label}
              href={href}
              target={href.startsWith('mailto') ? undefined : '_blank'}
              rel={href.startsWith('mailto') ? undefined : 'noopener noreferrer'}
              aria-label={`${label}: ${value}`}
              className="flex items-center gap-4 group terminal-card py-4"
            >
              <Icon
                size={18}
                className="text-terminal-green/60 group-hover:text-terminal-green transition-colors flex-shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-terminal-subtle text-xs font-mono tracking-widest uppercase mb-0.5">
                  {label}
                </p>
                <p className="text-terminal-text/80 text-sm group-hover:text-terminal-green transition-colors">
                  {value}
                </p>
              </div>
              <span className="ml-auto text-terminal-green/0 group-hover:text-terminal-green/50 transition-colors text-xs font-mono">
                {'->'}
              </span>
            </a>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}
