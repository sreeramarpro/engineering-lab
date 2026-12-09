import type { Metadata } from 'next';
import { IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { LearnerProvider } from '@/context/LearnerContext';
import { LibraryProvider } from '@/context/LibraryContext';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Engineering Lab — Phase 1: Become Technically Independent',
  description:
    'Interactive text-first engineering university teaching Python 3.14, Linux/WSL2, Git/GitHub, Networking, and Computer Science fundamentals.',
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem("color-scheme");
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = saved === "light" || saved === "dark" || saved === "light dark" ? saved : "dark";
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <LibraryProvider>
          <LearnerProvider>{children}</LearnerProvider>
        </LibraryProvider>
      </body>
    </html>
  );
}
