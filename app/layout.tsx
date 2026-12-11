import './globals.css';
import '@livekit/components-styles';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'MeetPro — Video Conference', description: 'MeetPro video conference platform' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="id"><body>{children}</body></html>; }
