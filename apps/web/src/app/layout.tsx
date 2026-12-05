import type { ReactNode } from 'react';
import { Chrome } from './chrome';
import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './globals.css';
import './scout.css';
export const metadata = {
  title: 'onleash · Agent onboarding',
  description:
    'Request a research agent, review its permissions and inspect the evidence.',
  referrer: 'no-referrer' as const,
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}
