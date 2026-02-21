'use client';
import { useState, useEffect, useRef } from 'react';

interface UseTypingEffectOptions {
  strings: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseMs?: number;
}

export function useTypingEffect({
  strings,
  typingSpeed = 80,
  deletingSpeed = 50,
  pauseMs = 1800,
}: UseTypingEffectOptions): string {
  const [displayed, setDisplayed] = useState('');
  const stringIndexRef = useRef(0);
  const charIndexRef = useRef(0);
  const isDeletingRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function tick() {
      const currentString = strings[stringIndexRef.current % strings.length];
      const isDeleting = isDeletingRef.current;
      const charIndex = charIndexRef.current;

      if (!isDeleting) {
        // Typing forward
        const next = currentString.slice(0, charIndex + 1);
        setDisplayed(next);
        charIndexRef.current = charIndex + 1;

        if (charIndexRef.current > currentString.length) {
          // Pause at end, then start deleting
          timeoutRef.current = setTimeout(() => {
            isDeletingRef.current = true;
            tick();
          }, pauseMs);
          return;
        }
      } else {
        // Deleting
        const next = currentString.slice(0, charIndex - 1);
        setDisplayed(next);
        charIndexRef.current = charIndex - 1;

        if (charIndexRef.current < 0) {
          // Move to next string
          isDeletingRef.current = false;
          charIndexRef.current = 0;
          stringIndexRef.current = (stringIndexRef.current + 1) % strings.length;
        }
      }

      timeoutRef.current = setTimeout(tick, isDeleting ? deletingSpeed : typingSpeed);
    }

    timeoutRef.current = setTimeout(tick, typingSpeed);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return displayed;
}
