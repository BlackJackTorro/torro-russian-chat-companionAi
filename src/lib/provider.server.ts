import { z } from 'zod';
export type ProviderMessage = { role:'system'|'user'|'assistant'; content:string };
export interface ChatProvider { complete(messages:ProviderMessage[]):Promise<string> }
export function providerStatus() { return {ready:!!process.env['OPENROUTER_API_KEY'] && !!process.env['OPENROUTER_MODEL']}; }
export function getProvider():ChatProvider {
 return { async complete(messages) {
  const key=process.env['OPENROUTER_API_KEY']; const model=process.env['OPENROUTER_MODEL'];
  if(!key || !model) throw new Error('ИИ ещё не подключён. Владелец должен добавить OPENROUTER_API_KEY и OPENROUTER_MODEL в настройках секретов.');
  const headers:Record<string,string>={'Content-Type':'application/json',Authorization:`Bearer ${key}`};
  if(process.env['OPENROUTER_SITE_URL']) headers['HTTP-Referer']=process.env['OPENROUTER_SITE_URL'];
  if(process.env['OPENROUTER_SITE_TITLE']) headers['X-Title']=process.env['OPENROUTER_SITE_TITLE'];
  const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers,body:JSON.stringify({model,messages,max_tokens:1800,stream:false})});
  if(!response.ok) throw new Error('Провайдер ИИ не ответил. Проверьте ключ, модель и баланс OpenRouter. Автоматического повтора не было.');
  const result=z.object({choices:z.array(z.object({message:z.object({content:z.string().min(1)})})).min(1)}).safeParse(await response.json());
  const text=result.success?result.data.choices[0]?.message.content:undefined;
  if(!text) throw new Error('OpenRouter вернул ответ без текста. Попробуйте другой запрос.');
  return text;
 }};
}