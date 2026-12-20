import { db } from '@/db';
import { trials } from '@/db/schema';
import { and, asc, eq, gt } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
const valid = (n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max;
const invalid=()=>NextResponse.json({error:'Invalid run'},{status:400});
export async function GET(req:NextRequest){
 const params=req.nextUrl.searchParams,circuit=Number(params.get('circuit')),difficulty=Number(params.get('difficulty'));
 if(!valid(circuit,13)||!valid(difficulty,2))return invalid();
 const entries=await db.select().from(trials).where(and(eq(trials.circuit,circuit),eq(trials.difficulty,difficulty))).orderBy(asc(trials.ms)).limit(10);
 return NextResponse.json(entries.map(({driver,ms,vehicle})=>({driver:driver===req.cookies.get('voltDriver')?.value?'You':'Driver '+driver.slice(0,5).toUpperCase(),ms,vehicle})));
}
export async function POST(req:NextRequest){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return invalid();
 const {circuit,difficulty,ms,vehicle}=await req.json().catch(()=>null)??{};
 if(!valid(circuit,13)||!valid(difficulty,2)||!valid(vehicle,19)||!valid(ms,7200000)||ms<15000)return invalid();
 const cookie=req.cookies.get('voltDriver')?.value;
 const driver=cookie&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(cookie)?cookie:crypto.randomUUID();
 await db.insert(trials).values({driver,circuit,difficulty,ms,vehicle}).onConflictDoUpdate({target:[trials.circuit,trials.difficulty,trials.driver],set:{ms,vehicle},setWhere:gt(trials.ms,ms)});
 const response=NextResponse.json({ok:true});
 response.cookies.set('voltDriver',driver,{httpOnly:true,sameSite:'lax',maxAge:31536000,path:'/'});
 return response;
}
