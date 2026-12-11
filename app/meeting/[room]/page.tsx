import MeetingRoom from '@/components/MeetingRoom';
export default async function Page({params,searchParams}:{params:Promise<{room:string}>;searchParams:Promise<{name?:string}>}){const p=await params;const q=await searchParams;return <MeetingRoom roomName={decodeURIComponent(p.room)} name={q.name||'Guest'}/>}
