import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import type {Session} from '@supabase/supabase-js';
import {supabase} from '../../lib/supabase';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {cached} from '../../lib/offline';
import {client,result,type Profile} from '../../lib/data';
export const AuthContext=createContext<{session:Session|null;loading:boolean;profile:Profile|null;profileLoading:boolean;profileError:Error|null}>({session:null,loading:true,profile:null,profileLoading:false,profileError:null});
export function AuthProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true);
 const qc=useQueryClient();
 useEffect(()=>{if(!supabase){setLoading(false);return}let mounted=true;supabase.auth.getSession().then(({data})=>{if(mounted){setSession(data.session);setLoading(false)}});const {data:{subscription}}=supabase.auth.onAuthStateChange((event,s)=>{if(mounted){setSession(s);setLoading(false);if(event==='SIGNED_OUT')qc.removeQueries({predicate:q=>!['canon','editions','chapter-verses-v2','mapping-v2'].includes(String(q.queryKey[0]))})}});return()=>{mounted=false;subscription.unsubscribe()}},[qc]);
 const p=useQuery({queryKey:['profile',session?.user.id],enabled:!!session,queryFn:()=>cached(session!.user.id+':profile',async()=>result(await client().from('profiles').select('*').eq('id',session!.user.id).maybeSingle()) as Profile|null),networkMode:'always'});
 return <AuthContext.Provider value={{session,loading,profile:p.data??null,profileLoading:!!session&&p.isPending,profileError:p.error}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
