import { createFileRoute } from '@tanstack/react-router';
import { queryOptions } from '@tanstack/react-query';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Chat } from '@/components/torro/chat';
import { getStatus } from '@/lib/torro.functions';
import { meta } from '@/lib/torro';
const statusOptions=queryOptions({queryKey:['provider-status'],queryFn:()=>getStatus(),staleTime:30000});
export const Route=createFileRoute('/')({validateSearch:(s):{thread?:string;fresh?:string}=>({...(typeof s['thread']==='string'?{thread:s['thread']}:{}),...(typeof s['fresh']==='string'?{fresh:s['fresh']}:{})}),loader:({context})=>context.queryClient.ensureQueryData(statusOptions),head:()=>meta('Ваш собеседник','Независимый ИИ с характером. Общение, творчество и идеи в пространстве Torro.'),component:Index,errorComponent:()=> <div className="page-content"><h1>Не удалось открыть чат</h1><p>Обновите страницу и проверьте соединение.</p></div>});
function Index(){const search=Route.useSearch();const {data}=useSuspenseQuery(statusOptions);return <Chat {...search} status={data}/>;}