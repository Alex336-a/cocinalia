import type { Metadata, Viewport } from 'next';
import './globals.css';
import BarraMovilCocinalia from '@/components/BarraMovilCocinalia';

export const metadata: Metadata = {
  title: 'Cocinalia',
  description: 'Directo a tu cocina',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased bg-white text-zinc-900 overflow-x-hidden">
        {children}
        <BarraMovilCocinalia />
      </body>
    </html>
  );
}