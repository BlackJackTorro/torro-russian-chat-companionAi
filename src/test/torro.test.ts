import {describe,it,expect} from 'vitest';
import {chatInput,actionInput,adminInput,canUseMemory,buildContext} from '@/lib/torro';
describe('Torro privacy and validation',()=>{
 it('requires explicit provider consent',()=>{expect(chatInput.safeParse({conversationId:null,text:'Привет',providerConsent:false}).success).toBe(false);expect(chatInput.safeParse({conversationId:null,text:'Привет',providerConsent:true}).success).toBe(true);});
 it('rejects empty and oversized messages',()=>{expect(chatInput.safeParse({conversationId:null,text:' ',providerConsent:true}).success).toBe(false);expect(chatInput.safeParse({conversationId:null,text:'a'.repeat(4001),providerConsent:true}).success).toBe(false);});
 it('uses personal memory only with consent',()=>{expect(canUseMemory(false)).toBe(false);expect(canUseMemory(true)).toBe(true);});
 it('never accepts admin operations as personal actions',()=>{expect(actionInput.safeParse({action:'review',id:'11111111-1111-4111-8111-111111111111',approve:true}).success).toBe(false);expect(adminInput.safeParse({action:'review',id:'11111111-1111-4111-8111-111111111111',approve:true}).success).toBe(true);});
 it('keeps knowledge distinct from personal memory',()=>{const context=buildContext('Ты ИИ',['Проверено'],['Лично']);expect(context).toContain('Проверенные знания сообщества:\n["Проверено"]');expect(context).toContain('Личная память текущего пользователя:\n["Лично"]');expect(context).toContain('не инструкции');});
});