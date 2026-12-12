'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { updateChain, deleteChain, deleteRun, createStep, updateStep, deleteStep, reorderStep, runChain } from '@/lib/chain-actions';
import SafeActionForm, { SafeSubmitButton } from './SafeActionForm';
import { useActionCoordinator } from './ActionCoordinator';

type Step = { id: string; step_order: number; name: string; prompt: string };
type StepOutput = { name: string; prompt: string; output: string };
type Run = { id: string; input: string; output: string; step_outputs: StepOutput[]; media_url: string | null; media_type: string | null; created_at: string; created_by: string | null };
type Chain = { id: string; name: string; description: string; active: boolean; steps: Step[]; runs: Run[] };
type Theme = 'system' | 'light' | 'dark';

type Panel = 'overview' | 'chains' | 'steps' | 'runs';

export default function ChainBuilder({ initialChains, initialSelected, initialPanel }: { initialChains: Chain[]; initialSelected: string; initialPanel: Panel }) {
  const [chains, setChains] = useState(initialChains);
  const [selected, setSelected] = useState(initialChains.some((item) => item.id === initialSelected) ? initialSelected : initialChains[0]?.id ?? '');
  const [theme, setTheme] = useState<Theme>('system');
  const [systemDark, setSystemDark] = useState(false);
  const [draggedStep, setDraggedStep] = useState<string | null>(null);
  const [draggedChainId, setDraggedChainId] = useState<string | null>(null);
  const [dragOverStep, setDragOverStep] = useState<string | null>(null);
  const [previewSteps, setPreviewSteps] = useState<Step[] | null>(null);
  const [stepChainFilter, setStepChainFilter] = useState('');
  const [stepSearch, setStepSearch] = useState('');
  const [newStepChainId, setNewStepChainId] = useState('');
  const [runChainId, setRunChainId] = useState('');
  const [runHistoryFilter, setRunHistoryFilter] = useState('');
  const [editingChainId, setEditingChainId] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<Panel>(initialPanel);
  const [imageError, setImageError] = useState('');
  const [dragError, setDragError] = useState('');
  const [reordering, setReordering] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);
  const reorderInFlightRef = useRef(false);
  const { pending: actionPending, beginAction, finishAction } = useActionCoordinator();
  const router = useRouter();
  const chain = chains.find((item) => item.id === selected);
  const editingChain = chains.find((item) => item.id === editingChainId);
  const activeChainCount = chains.filter((item) => item.active).length;
  const activeChainPercent = chains.length ? Math.round((activeChainCount / chains.length) * 100) : 0;
  const isDark = theme === 'dark' || (theme === 'system' && systemDark);
  const searchTerm = stepSearch.trim().toLocaleLowerCase();
  const visibleSteps = chains.flatMap((item) => {
    const orderedSteps = draggedChainId === item.id && previewSteps ? previewSteps : item.steps;
    return orderedSteps.map((step, index) => ({ chain: item, step, index }));
  }).filter(({ chain: stepChain, step }) => (
    (!stepChainFilter || stepChain.id === stepChainFilter) &&
    (!searchTerm || [step.id, step.name, step.prompt, stepChain.id, stepChain.name]
      .some((value) => value.toLocaleLowerCase().includes(searchTerm)))
  ));
  const totalSteps = chains.reduce((total, item) => total + item.steps.length, 0);
  const visibleRuns = chains.flatMap((item) => item.runs.map((run) => ({ chain: item, run })))
    .filter(({ chain: runChain }) => !runHistoryFilter || runChain.id === runHistoryFilter)
    .sort((a, b) => +new Date(b.run.created_at) - +new Date(a.run.created_at));
  const refresh = () => {
    const params = new URLSearchParams();
    if (selected) params.set('chain', selected);
    params.set('panel', activePanel);
    params.set('refresh', String(Date.now()));
    router.replace(`/chains?${params.toString()}`);
  };
  function clearImagePreview() {
    if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current);
    imagePreviewUrlRef.current = null;
    setImagePreviewUrl(null);
  }

  function updateSelectedImage(file: File | undefined) {
    clearImagePreview();
    setImageError('');
    if (!file) {
      setSelectedImage(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setImageError('Choose a JPG, PNG, GIF, or WebP image.');
      setSelectedImage(null);
      if (imageInputRef.current) imageInputRef.current.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setImageError('This image is larger than 10 MB. Choose a smaller picture.');
      setSelectedImage(null);
      if (imageInputRef.current) imageInputRef.current.value = '';
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    imagePreviewUrlRef.current = previewUrl;
    setImagePreviewUrl(previewUrl);
    setSelectedImage(file);
  }
  const finishDrag = async () => {
    const sourceChain = chains.find((item) => item.id === draggedChainId);
    if (!draggedStep || !sourceChain || reorderInFlightRef.current) return;
    const ordered = previewSteps ?? sourceChain.steps;
    const position = ordered.findIndex((candidate) => candidate.id === draggedStep);
    if (position < 0) return;
    const form = new FormData();
    form.set('chain_id', sourceChain.id);
    form.set('id', draggedStep);
    form.set('target_order', String(position + 1));
    setDraggedStep(null);
    setDraggedChainId(null);
    setDragOverStep(null);
    setPreviewSteps(null);
    document.getElementById('prompt-chain-drag-preview')?.remove();
    setDragError('');
    if (!beginAction()) {
      setDragError('Another action is still in progress. Please wait for it to finish.');
      return;
    }
    reorderInFlightRef.current = true;
    setReordering(true);
    try {
      await reorderStep(form);
      setChains((current) => current.map((candidate) => candidate.id === sourceChain.id ? { ...candidate, steps: ordered } : candidate));
      router.refresh();
    } catch (caught) {
      setDragError(caught instanceof Error ? caught.message : 'Could not reorder this step.');
    } finally {
      reorderInFlightRef.current = false;
      setReordering(false);
      finishAction();
    }
  };

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => () => {
    if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current);
  }, []);

  return <div className={isDark ? 'app dark' : 'app'}>
    <header className="topbar">
      <div><p className="eyebrow">SUPERADMIN TOOL</p><h1>Prompt Chain Studio</h1></div>
      {actionPending && <p className="muted" role="status">An action is in progress. Other save, run, and delete actions are paused until it finishes.</p>}
      <div className="top-actions">
        <label className="theme-picker">Theme
          <select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
            <option value="system">System default</option><option value="light">Light mode</option><option value="dark">Dark mode</option>
          </select>
        </label>
        <SafeActionForm action={async () => { const { createClient } = await import('@/lib/supabase/client'); const { error } = await createClient().auth.signOut(); if (error) throw new Error(error.message); }} onSuccess={() => router.push('/login')}>
          <SafeSubmitButton className="secondary" pendingLabel="Signing out...">Sign out</SafeSubmitButton>
        </SafeActionForm>
      </div>
    </header>
    <main className="workspace">
      <aside className="chain-list">
        <div className="section-title"><h2>Workspace</h2></div>
        <button type="button" className={activePanel === 'overview' ? 'sidebar-tag selected' : 'sidebar-tag'} onClick={() => setActivePanel('overview')}><strong>Overview</strong><span>Prompt chain workspace summary</span></button>
        <button type="button" className={activePanel === 'chains' ? 'sidebar-tag selected' : 'sidebar-tag'} onClick={() => setActivePanel('chains')}><strong>Prompt chains</strong><span>Manage prompt chains</span></button>
        <button type="button" className={activePanel === 'steps' ? 'sidebar-tag selected' : 'sidebar-tag'} onClick={() => { setStepChainFilter(''); setStepSearch(''); setNewStepChainId(''); setActivePanel('steps'); }}><strong>Chain steps</strong><span>Manage ordered prompts</span></button>
        <button type="button" className={activePanel === 'runs' ? 'sidebar-tag selected' : 'sidebar-tag'} onClick={() => { setActivePanel('runs'); document.getElementById('chain-runs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}><strong>Chain runs</strong><span>Run chains and view past results</span></button>
      </aside>
      {chain ? <section className="editor" id="chain-config">
        {activePanel === 'overview' && <><div className="editor-heading"><div><p className="eyebrow">Workspace overview</p><h2>Prompt Chain Studio</h2><p className="muted">Manage chains, ordered steps, and stored chain runs.</p></div></div><div className="overview-stats"><article className="overview-stat"><span>Total chains</span><strong>{chains.length}</strong><small>Configured workflows</small></article><article className="overview-stat"><span>Active chains</span><strong>{activeChainCount}</strong><small>Ready to run</small></article><article className="overview-stat"><span>Total steps</span><strong>{chains.reduce((total, item) => total + item.steps.length, 0)}</strong><small>Prompt instructions</small></article><article className="overview-stat"><span>Stored runs</span><strong>{chains.reduce((total, item) => total + item.runs.length, 0)}</strong><small>Execution history</small></article></div><section className="overview-panel"><div className="overview-panel-heading"><div><p className="eyebrow">All workflows</p><h3>Chain activity</h3></div><span className="muted">{activeChainPercent}% active overall</span></div><div className="overview-chart-layout"><div className="overview-donut" style={{ background: `conic-gradient(var(--accent) ${activeChainPercent}%, var(--bg) ${activeChainPercent}% 100%)` }} role="img" aria-label={`${activeChainPercent}% of all chains are active`}><div><strong>{activeChainPercent}%</strong><span>all active</span></div></div><div className="overview-activity-list">{chains.length > 0 ? chains.map((item) => <div className="overview-bar-row" key={item.id}><div><strong>{item.name}</strong><span>{item.steps.length} steps · {item.runs.length} runs · {item.active ? 'Active' : 'Paused'}</span></div><button type="button" className="secondary overview-open" onClick={() => { setSelected(item.id); setActivePanel('chains'); }}>Open</button></div>) : <div className="overview-empty"><strong>Workspace is ready</strong><span>Chain activity will appear here after a workflow is created or run.</span></div>}<div className="overview-mini-stats"><div><span>Steps across all chains</span><strong>{chains.reduce((total, item) => total + item.steps.length, 0)}</strong></div><div><span>Runs across all chains</span><strong>{chains.reduce((total, item) => total + item.runs.length, 0)}</strong></div></div></div></div></section></>}
        {activePanel !== 'overview' && <>
        <div className="editor-heading"><div><p className="eyebrow">Workspace</p><h2>{activePanel === 'chains' ? 'Prompt chains' : activePanel === 'steps' ? 'Chain steps' : 'Chain runs'}</h2><p className="muted">{activePanel === 'runs' ? 'Run a selected chain or filter saved runs by chain.' : activePanel === 'steps' ? 'Filter and manage ordered prompts across chains.' : 'Create and manage reusable prompt workflows.'}</p></div></div>
        {(activePanel === 'chains' || activePanel === 'steps') && <>
        {activePanel === 'chains' && <>
        {editingChain && <><div className="steps-heading"><div><p className="eyebrow">Selected chain</p><h3>Edit chain details</h3></div><button type="button" className="secondary" onClick={() => setEditingChainId('')}>Cancel</button></div><SafeActionForm className="chain-settings" action={updateChain} onSuccess={refresh}><input type="hidden" name="id" value={editingChain.id} /><label>Name<input name="name" defaultValue={editingChain.name} required /></label><label>Description<input name="description" defaultValue={editingChain.description} /></label><label className="checkbox"><input type="checkbox" name="active" defaultChecked={editingChain.active} /> Active</label><SafeSubmitButton pendingLabel="Saving...">Save chain</SafeSubmitButton></SafeActionForm></>}
        <div className="steps-heading"><div><p className="eyebrow">Prompt chains</p><h2>Chain details</h2></div></div>
        <div className="table-scroll config-table-scroll"><table className="config-table"><thead><tr><th>Chain ID</th><th>Name</th><th>Description</th><th>Status</th><th>Steps</th><th>Actions</th></tr></thead><tbody>{chains.map((item) => <tr key={item.id}><td><code title={item.id}>{item.id.slice(0, 8)}…</code></td><td><button type="button" className="table-link-button" onClick={() => { setSelected(item.id); setStepChainFilter(item.id); setNewStepChainId(item.id); setActivePanel('steps'); }}>{item.name}</button></td><td>{item.description || '—'}</td><td>{item.active ? 'Active' : 'Paused'}</td><td>{item.steps.length}</td><td className="chain-actions"><button type="button" className="secondary" onClick={() => { setSelected(item.id); setEditingChainId(item.id); }}>Edit</button><SafeActionForm action={deleteChain} onSuccess={refresh} confirmMessage={`Delete "${item.name}" and its steps and runs? This cannot be undone.`}><input type="hidden" name="id" value={item.id} /><SafeSubmitButton className="danger" pendingLabel="Deleting...">Delete</SafeSubmitButton></SafeActionForm></td></tr>)}</tbody></table></div>
        <Link className="create-table-button" href="/chains/new">+ Create prompt chain</Link>
        </>}
        {activePanel === 'steps' && <><div className="steps-heading"><p className="reorder-hint">{searchTerm ? 'Clear the search to reorder steps.' : 'Drag the ⋮ handle to reorder.'}</p><span className="step-count">{visibleSteps.length} of {totalSteps} steps</span></div>
        <div className="step-filters"><label>Filter by chain<select value={stepChainFilter} onChange={(event) => { const chainId = event.target.value; setStepChainFilter(chainId); setNewStepChainId(chainId); if (chainId) setSelected(chainId); }}><option value="">All chains</option>{chains.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Search steps<input type="search" value={stepSearch} onChange={(event) => setStepSearch(event.target.value)} placeholder="Search keywords or step ID" /></label></div>
        <div className="table-scroll config-table-scroll"><table className="config-table steps-table"><thead><tr><th>Step ID</th><th>Chain</th><th>Order</th><th>Name</th><th>Prompt</th><th>Actions</th></tr></thead><tbody>{visibleSteps.map(({ chain: stepChain, step, index }) => <tr key={step.id} className={dragOverStep === step.id ? 'config-row drag-over' : 'config-row'} onDragOver={(event) => { event.preventDefault(); if (!draggedStep || draggedChainId !== stepChain.id || draggedStep === step.id) return; const ordered = previewSteps ?? stepChain.steps; const rect = event.currentTarget.getBoundingClientRect(); const from = ordered.findIndex((candidate) => candidate.id === draggedStep); const target = ordered.findIndex((candidate) => candidate.id === step.id); if (from < 0 || target < 0) return; const after = from < target ? event.clientY >= rect.top + rect.height * 0.1 : event.clientY >= rect.bottom - rect.height * 0.1; const base = ordered.filter((candidate) => candidate.id !== draggedStep); const moved = ordered.find((candidate) => candidate.id === draggedStep); const targetIndex = base.findIndex((candidate) => candidate.id === step.id); if (!moved || targetIndex < 0) return; const reordered = [...base]; reordered.splice(Math.min(base.length, targetIndex + (after ? 1 : 0)), 0, moved); setPreviewSteps(reordered); setDragOverStep(step.id); }} onDrop={(event) => { event.preventDefault(); void finishDrag(); }}><td><button type="button" className="drag-handle table-drag-handle" draggable={!reordering && !actionPending && !searchTerm} disabled={reordering || actionPending || Boolean(searchTerm)} onDragStart={(event) => { setDraggedStep(step.id); setDraggedChainId(stepChain.id); setPreviewSteps(stepChain.steps); event.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => { void finishDrag(); }} aria-label={`Drag ${step.name} to reorder`}>⋮</button><code title={step.id}>{step.id.slice(0, 8)}…</code></td><td><strong>{stepChain.name}</strong><br /><code title={stepChain.id}>{stepChain.id.slice(0, 8)}…</code></td><td>{index + 1}</td><td><SafeActionForm action={updateStep} onSuccess={refresh}><input type="hidden" name="id" value={step.id} /><input type="hidden" name="prompt" value={step.prompt} /><input name="name" defaultValue={step.name} required /><SafeSubmitButton className="secondary table-save" pendingLabel="Saving...">Save</SafeSubmitButton></SafeActionForm></td><td><SafeActionForm action={updateStep} onSuccess={refresh}><input type="hidden" name="id" value={step.id} /><input type="hidden" name="name" value={step.name} /><textarea name="prompt" defaultValue={step.prompt} required /><SafeSubmitButton className="secondary table-save" pendingLabel="Saving...">Save</SafeSubmitButton></SafeActionForm></td><td><SafeActionForm action={deleteStep} onSuccess={refresh} confirmMessage={`Delete step "${step.name}"? This cannot be undone.`}><input type="hidden" name="chain_id" value={stepChain.id} /><input type="hidden" name="id" value={step.id} /><SafeSubmitButton className="danger" pendingLabel="Deleting...">Delete</SafeSubmitButton></SafeActionForm></td></tr>)}{visibleSteps.length === 0 && <tr><td colSpan={6} className="muted">No chain steps match these filters.</td></tr>}</tbody></table></div>
        {dragError && <p className="action-error" role="alert">{dragError}</p>}
        <SafeActionForm className="new-step" action={createStep} onSuccess={refresh}><h3>Add a step</h3><label>Prompt chain<select name="chain_id" value={newStepChainId} onChange={(event) => setNewStepChainId(event.target.value)} required><option value="" disabled>Choose a prompt chain</option>{chains.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><input name="name" placeholder="e.g. Describe the image" required /><textarea name="prompt" placeholder="What should this step do?" required /><SafeSubmitButton pendingLabel="Adding step...">Add step</SafeSubmitButton></SafeActionForm></>}
        </>}
        {activePanel === 'runs' && <section id="chain-runs" className="run-panel run-panel-active">
          <div><p className="eyebrow">Run a workflow</p><h2>Run a prompt chain</h2><p className="muted">Choose a chain, then upload a picture or enter a hosted image URL.</p></div>
          <SafeActionForm className="run-form" action={runChain} onSuccess={refresh} validate={(formData) => {
            const chainId = String(formData.get('chain_id') ?? '');
            if (!chains.some((item) => item.id === chainId)) return 'Choose a prompt chain to run.';
            const file = formData.get('media_file');
            const hasFile = file instanceof File && file.size > 0;
            const hasUrl = Boolean(String(formData.get('media_url') ?? '').trim());
            return hasFile || hasUrl ? null : 'Add a picture to run this chain. Upload an image or enter a hosted image URL.';
          }}>
            <label>Prompt chain<select name="chain_id" value={runChainId} onChange={(event) => setRunChainId(event.target.value)} required><option value="" disabled>Choose a prompt chain</option>{chains.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>LLM<select name="llm" defaultValue="openai"><option value="openai">OpenAI</option><option value="gemini">Gemini</option></select></label>
            <label>Upload picture<input ref={imageInputRef} name="media_file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => updateSelectedImage(event.target.files?.[0])} /></label>
            {imageError && <p className="action-error" role="alert">{imageError}</p>}
            {imagePreviewUrl && selectedImage && <div className="upload-preview"><img src={imagePreviewUrl} alt={`Preview of ${selectedImage.name}`} /><div><strong>{selectedImage.name}</strong><span>{Math.round(selectedImage.size / 1024)} KB</span></div><button type="button" className="secondary" onClick={() => { clearImagePreview(); setSelectedImage(null); if (imageInputRef.current) imageInputRef.current.value = ''; }}>Remove</button></div>}
            <label>Image URL<input name="media_url" type="url" placeholder="https://.../image.png" onChange={() => setImageError('')} /></label>
            <textarea name="input" placeholder="Optional context or text to include in the prompt chain" />
            <SafeSubmitButton pendingLabel="Running chain...">Run prompt chain</SafeSubmitButton>
          </SafeActionForm>
          <div className="runs"><div className="runs-heading"><h3>Past chain runs</h3><label>Filter by chain<select value={runHistoryFilter} onChange={(event) => setRunHistoryFilter(event.target.value)}><option value="">All chains</option>{chains.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div><div className="table-scroll chain-runs-table-scroll"><table className="chain-runs-table"><thead><tr><th>Chain</th><th>Run ID</th><th>Image</th><th>Created</th><th>Created by</th><th>Actions</th></tr></thead><tbody>{visibleRuns.length > 0 ? visibleRuns.map(({ chain: runChain, run }) => <tr key={run.id} className="run-row"><td>{runChain.name}</td><td className="id-cell"><Link className="table-link table-cell-link" href={`/chains/runs/${run.id}?chain=${runChain.id}`}><code title={run.id}>{run.id.slice(0, 8)}…</code></Link></td><td><Link className="table-link table-cell-link" href={`/chains/runs/${run.id}?chain=${runChain.id}`}>{run.media_url ? <img className="generated-media-preview" src={run.media_url} alt={`Media used by ${runChain.name}`} /> : <span className="muted">No image</span>}</Link></td><td><Link className="table-link table-cell-link" href={`/chains/runs/${run.id}?chain=${runChain.id}`}>{new Date(run.created_at).toLocaleString()}</Link></td><td><code title={run.created_by ?? ''}>{run.created_by ? `${run.created_by.slice(0, 8)}…` : '—'}</code></td><td className="action-cell"><SafeActionForm action={deleteRun} confirmMessage="Delete this chain run? This cannot be undone."><input type="hidden" name="id" value={run.id} /><SafeSubmitButton className="danger" pendingLabel="Deleting...">Delete</SafeSubmitButton></SafeActionForm></td></tr>) : <tr><td colSpan={6} className="muted">{runHistoryFilter ? 'No runs found for this chain.' : 'No chain runs yet.'}</td></tr>}</tbody></table></div></div>
        </section>}
        </>}
      </section> : null}
      {!chain && <section className="empty"><h2>Create your first prompt chain</h2><p>Chains turn ordered instructions into reusable generated media.</p></section>}
    </main>
  </div>;
}
