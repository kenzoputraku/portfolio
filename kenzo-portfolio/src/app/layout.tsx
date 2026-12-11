import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const worldSans = localFont({ src: './fonts/GeistVF.woff', variable: '--font-world-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Kenzo Ku | A World of Possibilities',
  description:
    'Explore the portfolio of Kenzo Ku, software engineer and curious builder. Fly a dragon through floating islands to discover projects, experience, and more.',
  keywords: ['Kenzo Ku', 'UCSD', 'Computer Science', 'Portfolio', 'Software Engineer', 'Machine Learning'],
  authors: [{ name: 'Kenzo Ku', url: 'https://github.com/kenzoputraku' }],
  openGraph: {
    title: 'Kenzo Ku | A World of Possibilities',
    description: 'An interactive portfolio among the clouds. Discover Kenzo’s projects, experience, and story.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${worldSans.variable} bg-terminal-bg text-terminal-text font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
