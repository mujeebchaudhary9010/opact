# OPACT Design System

## 1. Visual Identity ("Warm Editorial Intelligence")
OPACT avoids generic dark-neon AI templates in favor of a calm, tactile editorial aesthetic inspired by fine paper, architectural monographs, and botanical greens.

## 2. Color Tokens
| Token | Hex | Role |
|---|---|---|
| `--bg-ivory` | `#FAF8F3` | Primary canvas background |
| `--bg-cream` | `#F4F0E8` | Secondary surfaces, sidebar, subtle wells |
| `--bg-surface` | `#FFFFFF` | Elevated cards, inputs, modals |
| `--ink-primary` | `#16231F` | Primary body & heading text |
| `--ink-secondary` | `#4E5D57` | Secondary labels, metadata |
| `--ink-muted` | `#7A8781` | Captions, placeholders |
| `--forest` | `#183F35` | Primary brand accent, primary CTA, active nav |
| `--emerald` | `#26745C` | Positive indicators, links, focus rings |
| `--sage` | `#A9C5AD` | Soft highlights, progress tracks, tags |
| `--amber` | `#E9A94B` | Warnings, pending reminders, warm leads |
| `--coral` | `#E98B76` | Destructive actions, urgent deadlines, gaps |
| `--lavender` | `#B9A9D5` | AI insights, assistant accents, analytics |
| `--border-hairline` | `#E5DFD3` | Crisp 1px editorial dividers |

Optional user-selectable `dusk` theme maps surface tokens to deep slate-forest (`#111917` / `#182320`) while maintaining contrast ratios >= 4.5:1.

## 3. Typography
- **Headings**: `Plus Jakarta Sans` / `Manrope` (tight tracking `-0.02em`, weights 600–700).
- **Body & UI**: `Inter` (tabular-nums for metrics/salaries/dates).
- **Scale**: Display `30px`, H1 `24px`, H2 `19px`, H3 `16px`, Body `14px`, Small `12.5px`, Micro `11px` uppercase tracked labels.

## 4. Layout & Component Rules
- Max reading width for detail views (`1160px`), fluid grid for Kanban & directories.
- Consistent 1px `#E5DFD3` borders with soft shadow `0 1px 2px rgba(24,63,53,0.04)` and radius `12px` (cards) / `8px` (controls).
- Every screen uses shared primitives from `apps/web/src/components/ui/`: `Button`, `Input`, `Textarea`, `Select`, `Card`, `Badge`, `Tabs`, `Modal`, `Drawer`, `DataTable`, `EmptyState`, `LoadingState`, `ErrorBanner`, `ProgressRing`, `Toast`, `ConfirmDialog`, `PageHeader`.
- Respects `prefers-reduced-motion` for all transitions and SVG chart animations.
