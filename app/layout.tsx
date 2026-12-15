import type { Metadata } from 'next';
import { buildFaviconUri } from '@/lib/build-favicon-uri';
import { getLogoSrc } from '@/lib/get-logo-src';
import { inter, FONT_CLASS_MAP } from '@/lib/fonts';
import { TemplateLayout } from '@/components/custom/template-layout';
import { LogoSrcProvider } from '@/components/custom/logo-src-provider';
import '@/app/globals.css';
import './globals.css';
import './custom.css';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export function generateMetadata(): Metadata {
  const faviconUri = buildFaviconUri();
  return {
    title: process.env.NEXT_PUBLIC_DERIV_APP_NAME || 'Deriv Digits Trading App',
    description: 'A white-label trading application powered by Deriv',
    ...(faviconUri ? { icons: { icon: faviconUri } } : {}),
  };
}

const fontClass =
  FONT_CLASS_MAP[process.env.NEXT_PUBLIC_FONT_FAMILY ?? 'Inter'] ??
  inter.className;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const logoSrc = getLogoSrc();
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fontClass} bg-background`}
        style={{ margin: 0, padding: 0, width: '100%', maxWidth: '100vw', overflowX: 'hidden', overflowY: 'auto', height: 'auto', minHeight: '100dvh', touchAction: 'pan-y' }}
      >
        <style>{`
          html, body, #__next { height: auto !important; min-height: 100dvh !important; overflow-y: auto !important; overflow-x: hidden !important; }
          body > div, main, [class*="TemplateLayout"], [class*="template"] { height: auto !important; max-height: none !important; overflow: visible !important; overflow-y: auto !important; }
          * { overscroll-behavior-y: auto !important; }
        `}</style>
        <TemplateLayout>
          <LogoSrcProvider logoSrc={logoSrc}>{children}</LogoSrcProvider>
        </TemplateLayout>
      </body>
    </html>
  );
}
