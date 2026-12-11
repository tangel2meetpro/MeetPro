import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { roomService } from '@/lib/livekit';
import { randomBytes } from 'crypto';
export async function POST(req:NextRequest){try{const body=await req.json();const hostName=String(body.hostName||'').trim().slice(0,80);const title=String(body.title||'Meeting').trim().slice(0,120);if(!hostName)return NextResponse.json({error:'Nama host wajib diisi'}, {status:400});const roomName='meet-'+randomBytes(5).toString('hex');await roomService().createRoom({name:roomName,maxParticipants:500,emptyTimeout:600});const meeting=await prisma.meeting.create({data:{roomName,title,hostName,maxParticipants:500,isPublic:true}});return NextResponse.json({id:meeting.id,roomName});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Tidak dapat membuat meeting'}, {status:500});}}
export async function GET(){try{const meetings=await prisma.meeting.findMany({orderBy:{createdAt:'desc'},take:100,include:{_count:{select:{recordings:true,participants:true}}}});return NextResponse.json(meetings);}catch(e){return NextResponse.json({error:'Database belum tersedia'}, {status:503});}}
