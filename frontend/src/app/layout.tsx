import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '../components/Providers';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LexiForm — Turn any text into an interactive quiz',
  description:
    'Paste educational content or a topic, and LexiForm generates a quiz with multiple choice, matching, fill-in-the-blank, and true/false questions — instantly.',
  openGraph: {
    title: 'LexiForm — Interactive Quiz Generator',
    description: 'Turn any text into an interactive quiz. Powered by AI.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${jakarta.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
