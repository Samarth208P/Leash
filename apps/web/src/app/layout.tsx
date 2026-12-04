import type { ReactNode } from 'react';
import { Chrome } from './chrome';
import './globals.css';
import './scout.css';
export const metadata = {
  title: 'onleash · Agent onboarding',
  description: 'Request a research agent, review its permissions and inspect the evidence.',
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
