import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { actionInput, adminInput, chatInput, buildContext, canUseMemory } from './torro';

export const getStatus=createServerFn({method:'GET'}).handler(async()=>{const {providerStatus}=await import('./provider.server'); return providerStatus();});
export const getAccount=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 setResponseHeader('Cache-Control','no-store');
 const {data,error}=await context.supabase.auth.getUser(); if(error||!data.user) throw new Error('Войдите в аккаунт заново.');
 const profile=await context.supabase.from('profiles').select('*').eq('id',context.userId).single();
 const role=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});
 const conversations=await context.supabase.from('conversations').select('*').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(50);
 const memories=await context.supabase.from('personal_memories').select('*').order('created_at',{ascending:false}).limit(50);
 if(profile.error||role.error||conversations.error||memories.error) throw new Error('Не удалось загрузить личные данные.');
 return {profile:profile.data,isAdmin:role.data===true,conversations:conversations.data,memories:memories.data};
});
export const getMessages=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator((v)=>z.object({id:z.string().uuid()}).parse(v)).handler(async({context,data})=>{
 setResponseHeader('Cache-Control','no-store');
 const result=await context.supabase.from('messages').select('*').eq('conversation_id',data.id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(100);
 if(result.error) throw new Error('Не удалось загрузить диалог.'); return result.data.reverse();
});
export const sendChat=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v)=>chatInput.parse(v)).handler(async({context,data})=>{
 setResponseHeader('Cache-Control','no-store');
 const {data:auth,error:authError}=await context.supabase.auth.getUser(); if(authError||!auth.user) throw new Error('Войдите в аккаунт заново.');
 const {getProvider,providerStatus}=await import('./provider.server'); if(!providerStatus().ready) throw new Error('ИИ ещё не подключён. Нужны OPENROUTER_API_KEY и OPENROUTER_MODEL.');
 let id=data.conversationId;
 if(id) {const c=await context.supabase.from('conversations').select('id').eq('id',id).eq('user_id',context.userId).single();if(c.error||!c.data) throw new Error('Диалог недоступен.');}
 else {const c=await context.supabase.from('conversations').insert({user_id:context.userId,title:data.text.slice(0,70)}).select('id').single();if(c.error||!c.data) throw new Error('Не удалось создать диалог.');id=c.data.id;}
 const previous=await context.supabase.from('messages').select('role,content').eq('conversation_id',id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(30);
 const profile=await context.supabase.from('profiles').select('memory_consent').eq('id',context.userId).single();
 const knowledge=await context.supabase.from('knowledge_items').select('content').order('created_at',{ascending:false}).limit(20);
 const settings=await context.supabase.from('app_settings').select('personality').eq('id','personality').single();
 if(previous.error||profile.error||knowledge.error||settings.error) throw new Error('Не удалось подготовить контекст.');
 let memories:string[]=[];
 if(canUseMemory(profile.data.memory_consent)){const m=await context.supabase.from('personal_memories').select('content').eq('user_id',context.userId).limit(20);if(m.error) throw new Error('Не удалось загрузить память.');memories=m.data.map(x=>x.content);}
 const system=buildContext(settings.data.personality,knowledge.data.map(x=>x.content),memories);
 const history=(previous.data??[]).reverse().map(x=>({role:x.role==='assistant'?'assistant' as const:'user' as const,content:x.content}));
 const reply=await getProvider().complete([{role:'system',content:system},...history,{role:'user',content:data.text}]);
 // Both messages are saved in one insert, only after verified ownership and completed inference.
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const saved=await supabaseAdmin.from('messages').insert([{conversation_id:id,role:'user',content:data.text,created_at:new Date().toISOString()},{conversation_id:id,role:'assistant',content:reply,created_at:new Date(Date.now()+1).toISOString()}]).select('*');
 if(saved.error) throw new Error('Ответ получен, но сохранить его не удалось. Не отправляйте повторно автоматически.');
 return {conversationId:id,messages:saved.data};
});
export const accountAction=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>actionInput.parse(v)).handler(async({context,data})=>{
 setResponseHeader('Cache-Control','no-store'); const db=context.supabase; const uid=context.userId;
 if(data.action==='profile'){const r=await db.from('profiles').update({display_name:data.name,memory_consent:data.consent}).eq('id',uid);if(r.error)throw new Error('Не удалось сохранить настройки.');}
 if(data.action==='memory'){const r=await db.from('personal_memories').insert({user_id:uid,content:data.content});if(r.error)throw new Error('Разрешите личную память в настройках.');}
 if(data.action==='clearMemory'){const r=await db.from('personal_memories').delete().eq('user_id',uid);if(r.error)throw new Error('Не удалось очистить память.');}
 if(data.action==='candidate'){const r=await db.from('knowledge_candidates').insert({user_id:uid,content:data.content});if(r.error)throw new Error('Не удалось отправить предложение.');}
 if(data.action==='feedback'){const r=await db.from('response_feedback').upsert({user_id:uid,message_id:data.messageId,rating:data.rating},{onConflict:'user_id,message_id'});if(r.error)throw new Error('Не удалось сохранить отзыв.');}
 if(data.action==='deleteData'){
  for(const table of ['personal_memories','response_feedback','knowledge_candidates','conversations'] as const){const r=await db.from(table).delete().eq('user_id',uid);if(r.error)throw new Error('Удаление не завершено. Повторите очистку.');}
  const r=await db.from('profiles').update({display_name:'Участник',memory_consent:false,language:'ru'}).eq('id',uid);if(r.error)throw new Error('Не удалось сбросить профиль.');
 }
 return {ok:true};
});
export const exportAccount=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 setResponseHeader('Cache-Control','no-store'); const output:Record<string,unknown[]>={};
 for(const table of ['profiles','conversations','messages','personal_memories','response_feedback','knowledge_candidates'] as const){
  const rows:unknown[]=[];let offset=0;
  for(;;){const r=await context.supabase.from(table).select('*').order('id').range(offset,offset+199);if(r.error)throw new Error('Экспорт не завершён. Файл не создан.');if(!r.data.length)break;rows.push(...r.data);offset+=r.data.length;}
  output[table]=rows;
 }
 return output;
});
export const getAdmin=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 setResponseHeader('Cache-Control','no-store');const role=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(role.error||!role.data)throw new Error('Доступ только для администратора.');
 const stats=await context.supabase.rpc('torro_stats');const settings=await context.supabase.from('app_settings').select('personality').eq('id','personality').single();
 const candidates=await context.supabase.from('knowledge_candidates').select('*').eq('status','pending').order('created_at').order('id').limit(50);
 if(stats.error||settings.error||candidates.error)throw new Error('Не удалось загрузить администрирование.');
 return {stats:stats.data,personality:settings.data.personality,candidates:candidates.data};
});
export const adminAction=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>adminInput.parse(v)).handler(async({context,data})=>{
 setResponseHeader('Cache-Control','no-store');const role=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(role.error||!role.data)throw new Error('Доступ запрещён.');
 const r=data.action==='review'?await context.supabase.rpc('review_knowledge',{candidate_id:data.id,approve:data.approve}):await context.supabase.from('app_settings').update({personality:data.text}).eq('id','personality');
 if(r.error)throw new Error('Изменение не сохранено. Возможно, предложение уже рассмотрено.');return {ok:true};
});