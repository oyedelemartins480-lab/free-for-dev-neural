import type { Metadata, Viewport } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/600.css';
import '../src/styles.css';

const title = 'Free for Developers — Neural Network of Free Dev Tools';
const description = 'Explore 1,300+ free developer tiers from free-for.dev as a living 3D neural network. Orbit lobes of related tools, dive into categories and discover hosting, databases, CI, AI APIs and more.';

const site = process.env.SITE_URL || 'https://oyedelemartins480-lab.github.io/free-for-dev-neural/';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  keywords: ['free for developers', 'free-for.dev', 'free tier', 'developer tools', 'free hosting', 'free API', '3D knowledge graph'],
  openGraph: { title, description, type: 'website', url: site, images: [{ url: 'og.png', width: 1200, height: 630, alt: 'A glowing 3D neural network of free developer tools' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['og.png'] },
  icons: { icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%2306070c%22/%3E%3Ccircle cx=%229%22 cy=%2216%22 r=%223.5%22 fill=%22%234fd1ff%22/%3E%3Ccircle cx=%2222%22 cy=%229%22 r=%223.5%22 fill=%22%23ff6fd8%22/%3E%3Ccircle cx=%2222%22 cy=%2223%22 r=%223.5%22 fill=%22%23a594ff%22/%3E%3C/svg%3E' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#06070c' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
