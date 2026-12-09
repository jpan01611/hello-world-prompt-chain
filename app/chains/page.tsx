import { requireSuperadmin } from '@/lib/auth';
import ChainBuilder from './ChainBuilder';

type Panel = 'overview' | 'chains' | 'steps' | 'runs';

export default async function ChainsPage({ searchParams }: { searchParams: Promise<{ chain?: string; panel?: string; refresh?: string }> }) {
  const { supabase } = await requireSuperadmin();
  const params = await searchParams;
  const panel: Panel = ['overview', 'chains', 'steps', 'runs'].includes(params.panel ?? '')
    ? params.panel as Panel
    : 'overview';
  const select = 'id, name, description, active, prompt_chain_steps(id, step_order, name, prompt), prompt_chain_runs(id, input, output, step_outputs, media_url, media_type, created_at, created_by)';
  const primary = await supabase.from('prompt_chains').select(select).order('created_at', { ascending: false });
  const result = primary.error?.message.includes('step_outputs') || primary.error?.message.includes('media_url') || primary.error?.message.includes('media_type')
    ? await supabase.from('prompt_chains').select('id, name, description, active, prompt_chain_steps(id, step_order, name, prompt), prompt_chain_runs(id, input, output, created_at)').order('created_at', { ascending: false })
    : primary;
  if (result.error) throw new Error(`Unable to load prompt chains: ${result.error.message}`);
  const initialChains = (result.data ?? []).map((chain) => ({
    id: chain.id,
    name: chain.name,
    description: chain.description,
    active: chain.active,
    steps: [...(chain.prompt_chain_steps ?? [])].sort((a, b) => a.step_order - b.step_order),
    runs: [...(chain.prompt_chain_runs ?? [])].map((run) => {
      const record = run as Record<string, unknown>;
      return {
        ...run,
        step_outputs: Array.isArray(record.step_outputs) ? record.step_outputs as { name: string; prompt: string; output: string }[] : [],
        media_url: typeof record.media_url === 'string' ? record.media_url : null,
        media_type: typeof record.media_type === 'string' ? record.media_type : null,
        created_by: typeof record.created_by === 'string' ? record.created_by : null,
      };
    }).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)),
  }));
  return <ChainBuilder key={`${params.chain ?? ''}:${panel}:${params.refresh ?? ''}`} initialChains={initialChains} initialSelected={params.chain ?? ''} initialPanel={panel} />;
}
