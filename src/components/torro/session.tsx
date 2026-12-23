import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getAccount } from '@/lib/torro.functions';
const SessionContext=createContext<{user:User|null;ready:boolean;account:Awaited<ReturnType<typeof getAccount>>|undefined;refresh:()=>void;error:string}>({user:null,ready:false,account:undefined,refresh:()=>{},error:''});
export function SessionProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null);const [ready,setReady]=useState(false);const fn=useServerFn(getAccount);
 useEffect(()=>{let active=true;const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{if(active){setUser(s?.user??null);setReady(true);}});void supabase.auth.getUser().then(({data})=>{if(active){setUser(data.user);setReady(true);}});return()=>{active=false;subscription.unsubscribe();};},[]);
 const query=useQuery({queryKey:['account',user?.id],queryFn:()=>fn(),enabled:!!user,retry:false});
 return <SessionContext.Provider value={{user,ready,account:query.data,refresh:()=>{void query.refetch();},error:query.error?'Не удалось загрузить аккаунт. Попробуйте снова.':''}}>{children}</SessionContext.Provider>;
}
export function useSession(){return useContext(SessionContext);}