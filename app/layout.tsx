import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account Brief · Executive briefings',
  description: 'Executive briefings across sales, consulting and delivery.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
