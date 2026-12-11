import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest { return { name: 'MeetPro Video Conference', short_name: 'MeetPro', description: 'MeetPro video conference', start_url: '/', display: 'standalone', background_color: '#080d18', theme_color: '#080d18', icons: [] }; }
