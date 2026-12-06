/* Project glass wrapper layer.
   Pages import glass components from here only — never directly from the
   vendor directory — so the official kit (src/components/liquid-glass,
   read-only) can be re-copied/upgraded without touching page code.
   This file only re-exports the official API; it copies no internals. */
export { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
export type { GlassButtonProps, GlassCardProps, GlassTabsProps } from '@/components/liquid-glass'
export { GlassSearch } from '@/components/liquid-glass/glass-search'
export type { GlassSearchProps, GlassSearchLayer, GlassSearchItem } from '@/components/liquid-glass/glass-search'
export { GlassSelect } from '@/components/liquid-glass/glass-select'
export type { GlassSelectProps } from '@/components/liquid-glass/glass-select'
