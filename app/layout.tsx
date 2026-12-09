import type { Metadata } from 'next';
import './globals.css';
import { ActionProvider } from './chains/ActionCoordinator';
export const metadata: Metadata = { title: 'Prompt Chain Studio', description: 'Build and run prompt chains.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><ActionProvider>{children}</ActionProvider></body></html>; }

