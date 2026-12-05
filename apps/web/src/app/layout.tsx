import type { ReactNode } from 'react';
import { Chrome } from './chrome';
import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './globals.css';
import './scout.css';
import './slush.css';
import './motion.css';
export const metadata = {
  title: 'onleash · Agent identity and governance',
  description:
    'Register agents, connect to organizations, and govern access with scoped permissions and usage history.',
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
