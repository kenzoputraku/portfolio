'use client';
import { useTypingEffect } from '@/hooks/useTypingEffect';

interface TypingAnimationProps {
  strings: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseMs?: number;
  className?: string;
  prefix?: string;
}

export default function TypingAnimation({
  strings,
  typingSpeed,
  deletingSpeed,
  pauseMs,
  className = '',
  prefix = '',
}: TypingAnimationProps) {
  const displayed = useTypingEffect({ strings, typingSpeed, deletingSpeed, pauseMs });

  return (
    <span className={`font-mono ${className}`}>
      {prefix && <span className="text-terminal-green/70">{prefix}</span>}
      <span>{displayed}</span>
      <span className="text-terminal-green animate-blink">_</span>
    </span>
  );
}
