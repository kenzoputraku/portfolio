import { OWNER } from '@/lib/constants';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-terminal-green/10 py-8 px-4 md:px-12">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-terminal-subtle text-xs font-mono">
        <span>
          <span className="text-terminal-green/50 mr-1">©</span>
          {year} {OWNER.name}
        </span>
        <span>
          Built with{' '}
          <span className="text-terminal-green/70">Next.js</span>
          {' '}+{' '}
          <span className="text-terminal-green/70">Tailwind</span>
        </span>
      </div>
    </footer>
  );
}
