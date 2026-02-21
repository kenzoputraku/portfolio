interface GlitchTextProps {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'span' | 'p';
}

export default function GlitchText({
  text,
  className = '',
  as: Tag = 'h1',
}: GlitchTextProps) {
  return (
    <Tag data-text={text} className={`glitch ${className}`}>
      {text}
    </Tag>
  );
}
