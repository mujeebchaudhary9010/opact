import { create } from 'zustand';

export type ToastItem = {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
};

type ToastState = {
  items: ToastItem[];
  push: (item: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
};

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (item) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ items: [...state.items.slice(-3), { ...item, id }] }));
    setTimeout(() => {
      set((state) => ({ items: state.items.filter((t) => t.id !== id) }));
    }, 4200);
  },
  dismiss: (id) =>
    set((state) => ({ items: state.items.filter((t) => t.id !== id) })),
}));

export function toast(
  title: string,
  detail?: string,
  tone: ToastItem['tone'] = 'success',
) {
  useToastStore.getState().push({ title, detail, tone });
}

export function ToastViewport() {
  const { items, dismiss } = useToastStore();
  if (items.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="animate-enter flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-3.5 shadow-lg"
        >
          <div className="flex items-start gap-2.5">
            <span
              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  item.tone === 'error'
                    ? 'var(--coral)'
                    : item.tone === 'info'
                      ? 'var(--amber)'
                      : 'var(--emerald)',
              }}
            />
            <div>
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {item.title}
              </p>
              {item.detail ? (
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            Close
          </button>
        </div>
      ))}
    </div>
  );
}
