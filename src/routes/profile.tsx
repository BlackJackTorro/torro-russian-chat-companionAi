import { createFileRoute } from '@tanstack/react-router';
import { Profile } from '@/components/torro/profile';
import { meta } from '@/lib/torro';
export const Route=createFileRoute('/profile')({head:()=>meta('Профиль и память','Согласие, личная память, экспорт и удаление данных Torro.'),component:Profile});