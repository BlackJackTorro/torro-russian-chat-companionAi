import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { Chat } from '@/components/torro/chat';
import { getStatus } from '@/lib/torro.functions';
import { meta } from '@/lib/torro';

// Provider readiness is checked in the background. It must never prevent the chat
// shell from rendering inside VK's WebView or a regular browser.
const statusOptions = queryOptions({
  queryKey: ['provider-status'],
  queryFn: () => getStatus(),
  staleTime: 30000,
  retry: false,
});

export const Route = createFileRoute('/')({
  validateSearch: (s): { thread?: string; fresh?: string } => ({
    ...(typeof s['thread'] === 'string' ? { thread: s['thread'] } : {}),
    ...(typeof s['fresh'] === 'string' ? { fresh: s['fresh'] } : {}),
  }),
  head: () =>
    meta(
      'Ваш собеседник',
      'Независимый ИИ с характером. Общение, творчество и идеи в пространстве Torro.',
    ),
  component: Index,
  errorComponent: () => (
    <div className="page-content">
      <h1>Не удалось открыть чат</h1>
      <p>Обновите страницу и проверьте соединение.</p>
    </div>
  ),
});

function Index() {
  const search = Route.useSearch();
  const statusQuery = useQuery(statusOptions);
  return <Chat {...search} status={statusQuery.data ?? { ready: false }} />;
}
