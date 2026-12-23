import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getAccount } from '@/lib/torro.functions';

const SessionContext = createContext<{
  user: User | null;
  ready: boolean;
  account: Awaited<ReturnType<typeof getAccount>> | undefined;
  refresh: () => void;
  error: string;
}>({
  user: null,
  ready: false,
  account: undefined,
  refresh: () => {},
  error: '',
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const fn = useServerFn(getAccount);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user ?? null);
        setSessionError('');
        setReady(true);
      }
    });

    // A stalled Supabase request must not keep the entire Mini App on
    // an endless loading screen. Resolve the shell after 10 seconds and
    // retain a useful diagnostic in the browser console.
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Supabase getUser timed out after 10 seconds')), 10_000);
    });

    void Promise.race([supabase.auth.getUser(), timeout])
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('[Torro session] Supabase getUser failed:', error);
          setSessionError('Не удалось проверить подключение к аккаунту. Проверьте соединение и попробуйте войти снова.');
        } else {
          setUser(data.user);
          setSessionError('');
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('[Torro session] Session initialization failed:', error);
        setSessionError('Не удалось связаться с сервером авторизации. Приложение откроется в ограниченном режиме.');
      })
      .finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
        if (active) setReady(true);
      });

    return () => {
      active = false;
      if (timeoutId) clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const query = useQuery({
    queryKey: ['account', user?.id],
    queryFn: () => fn(),
    enabled: !!user,
    retry: false,
  });

  return (
    <SessionContext.Provider
      value={{
        user,
        ready,
        account: query.data,
        refresh: () => {
          void query.refetch();
        },
        error: sessionError || (query.error ? 'Не удалось загрузить аккаунт. Попробуйте снова.' : ''),
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
