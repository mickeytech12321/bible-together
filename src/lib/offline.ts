import Dexie,{type Table} from 'dexie';
import {rpc,client} from './data';
export type Operation={id:string;userId:string;journeyId:string;chapterId:string;createdAt:number;status:'pending'|'failed';error?:string};
class OfflineDB extends Dexie {
 queue!:Table<Operation,string>; cache!:Table<{key:string;value:unknown;updated:number},string>;
 constructor(){super('bible-together-v2');this.version(1).stores({queue:'id,userId,journeyId,status',cache:'key'})}
}
export const db=new OfflineDB();
export async function cached<T>(key:string,fetcher:()=>Promise<T>):Promise<T>{try{if(!navigator.onLine){const entry=await db.cache.get(key);if(entry)return entry.value as T}const value=await fetcher();await db.cache.put({key,value,updated:Date.now()}).catch(()=>{});return value}catch(e){if(!navigator.onLine||e instanceof TypeError||(e instanceof Error&&/fetch|network/i.test(e.message))){const entry=await db.cache.get(key);if(entry)return entry.value as T}throw e}}
export async function enqueue(userId:string,journeyId:string,chapterId:string){const old=await db.queue.where('userId').equals(userId).filter(x=>x.journeyId===journeyId&&x.chapterId===chapterId).first();if(old)return old;const op:Operation={id:crypto.randomUUID(),userId,journeyId,chapterId,createdAt:Date.now(),status:'pending'};await db.queue.add(op);return op}
let running=false;
export async function flush(userId:string){if(running||!navigator.onLine)return;running=true;try{for(const op of await db.queue.where('userId').equals(userId).toArray()){try{const {data}=await client().auth.getSession();if(data.session?.user.id!==userId)return;await rpc('sync_chapter',{p_journey:op.journeyId,p_chapter:op.chapterId,p_operation:op.id,p_expected_user:userId});await db.queue.delete(op.id)}catch(e){await db.queue.update(op.id,{status:'failed',error:e instanceof Error?e.message:String(e)})}}}finally{running=false}}
