import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Queinb — Collaborative Goal-Oriented Browsing Workspace',
  description:
    'Capture browsing context, turn bookmarks into insight cards, and collaborate across Themes, Projects, and Tasks.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-md-surface text-md-on-surface antialiased">
        {children}
      </body>
    </html>
  );
}
