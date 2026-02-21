import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kenzo Ku | CS @ UCSD',
  description:
    'Personal portfolio of Kenzo Ku — Computer Science student, ML researcher, and CS tutor at UC San Diego.',
  keywords: ['Kenzo Ku', 'UCSD', 'Computer Science', 'Portfolio', 'Software Engineer', 'Machine Learning'],
  authors: [{ name: 'Kenzo Ku', url: 'https://github.com/kenzoputraku' }],
  openGraph: {
    title: 'Kenzo Ku | CS @ UCSD',
    description: 'CS student, ML researcher, and CS tutor at UC San Diego.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-terminal-bg text-terminal-text font-mono antialiased">
        {children}
      </body>
    </html>
  );
}
