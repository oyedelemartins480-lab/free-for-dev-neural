import type { Metadata, Viewport } from 'next';
import '../src/styles.css';

const title = 'Free for Developers — Neural Network of Free Dev Tools';
const description = 'Explore 1,300+ free developer tiers from free-for.dev as a living 3D neural network. Orbit lobes of related tools, dive into categories and discover hosting, databases, CI, AI APIs and more.';

export const metadata: Metadata = {
  title,
  description,
  keywords: ['free for developers', 'free-for.dev', 'free tier', 'developer tools', 'free hosting', 'free API', '3D knowledge graph'],
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
  icons: { icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%2306070c%22/%3E%3Ccircle cx=%229%22 cy=%2216%22 r=%223.5%22 fill=%22%234fd1ff%22/%3E%3Ccircle cx=%2222%22 cy=%229%22 r=%223.5%22 fill=%22%23ff6fd8%22/%3E%3Ccircle cx=%2222%22 cy=%2223%22 r=%223.5%22 fill=%22%23a594ff%22/%3E%3C/svg%3E' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#06070c' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Unbounded:wght@500;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
