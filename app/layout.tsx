// app/layout.tsx
import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { DM_Sans, Instrument_Serif } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/toaster';
import { CommandPalette } from '@/components/layout/command-palette';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-cal',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Cognify — AI Study Intelligence', template: '%s | Cognify' },
  description: 'Analyze your academic performance with predictive insights, adaptive study plans, and actionable recommendations from Cognify.',
  keywords: ['study', 'AI', 'recommendations', 'education', 'marks', 'performance', 'Cognify'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={`${dmSans.variable} ${instrumentSerif.variable} font-sans antialiased`}>
          <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
            {children}
            <Toaster />
            <CommandPalette />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
