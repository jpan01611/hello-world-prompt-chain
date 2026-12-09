'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSuperadmin } from '@/lib/auth';
import OpenAI from 'openai';
import sharp from 'sharp';
function text(form: FormData, key: string) { return String(form.get(key) ?? '').trim(); }
type Llm = 'openai' | 'gemini';
async function generateWithLlm(llm: Llm, instruction: string, previousOutput: string, mediaUrl: string) {
  const prompt = `You are creating content for Columbia University. Keep image descriptions accurate and grounded in what is visible. When the step asks for a caption or other creative output, make it genuinely funny and clearly related to Columbia University life, campus culture, students, professors, classes, libraries, or NYC, without inventing specific real people or making harmful claims.\n\nExecute this prompt-chain step.\n\nStep instruction:\n${instruction}\n\nPrevious step output:\n${previousOutput}`;
  if (llm === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.');
    const openai = new OpenAI({ apiKey, maxRetries: 0, timeout: 45_000 });
    const content = mediaUrl ? [{ type: 'text' as const, text: prompt }, { type: 'image_url' as const, image_url: { url: mediaUrl } }] : [{ type: 'text' as const, text: prompt }];
    const response = await openai.chat.completions.create({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages: [{ role: 'user', content }] });
    return response.choices[0]?.message?.content?.trim() || '';
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured.');
  const parts: ({ text: string } | { inline_data: { mime_type: string; data: string } })[] = [{ text: prompt }];
  if (mediaUrl) {
    let imageResponse: Response;
    try {
      imageResponse = await fetch(mediaUrl, { signal: AbortSignal.timeout(45_000) });
    } catch (caught) {
      if (caught instanceof Error && (caught.name === 'TimeoutError' || caught.name === 'AbortError')) {
        throw new Error('Gemini timed out while loading the image. Try a smaller picture or a different image URL.');
      }
      throw caught;
    }
    if (!imageResponse.ok) throw new Error('The selected image could not be read by Gemini.');
    try {
      const image = await sharp(Buffer.from(await imageResponse.arrayBuffer()), { animated: false })
        .jpeg({ quality: 85 })
        .toBuffer();
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: image.toString('base64') } });
    } catch (caught) {
      const detail = caught instanceof Error ? caught.message : 'unsupported image format';
      throw new Error(`Could not decode image for Gemini: ${detail}`);
    }
  }
  let response: Response;
  try {
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { maxOutputTokens: 600 },
      }),
    });
  } catch (caught) {
    if (caught instanceof Error && (caught.name === 'TimeoutError' || caught.name === 'AbortError')) {
      throw new Error('Gemini did not respond within 45 seconds. Try again or switch LLM.');
    }
    throw caught;
  }
  const body = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message || 'Gemini request failed.');
  return body.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim() || '';
}
async function fail<T>(result: { error: { message: string } | null }, value?: T) { if (result.error) throw new Error(result.error.message); return value; }
export async function createChain(form: FormData) { const { supabase } = await requireSuperadmin(); const name = text(form, 'name'); if (!name) throw new Error('Enter a name for the prompt chain.'); const result = await supabase.from('prompt_chains').insert({ name, description: text(form,'description'), active: true }).select('id').single(); await fail(result); revalidatePath('/chains'); }
export async function createChainWithOptionalStep(form: FormData) {
  const { supabase } = await requireSuperadmin();
  const name = text(form, 'name');
  const stepName = text(form, 'step_name');
  const prompt = text(form, 'prompt');
  if (!name) throw new Error('Enter a name for the prompt chain.');
  if ((stepName && !prompt) || (!stepName && prompt)) {
    throw new Error('Provide both a step name and prompt, or leave both blank.');
  }
  const result = await supabase.from('prompt_chains').insert({ name, description: text(form, 'description'), active: true }).select('id').single();
  await fail(result);
  const chain = result.data;
  if (!chain) throw new Error('The prompt chain was not created.');
  if (stepName && prompt) {
    const stepResult = await supabase.from('prompt_chain_steps').insert({ chain_id: chain.id, step_order: 1, name: stepName, prompt });
    if (stepResult.error) {
      const cleanup = await supabase.from('prompt_chains').delete().eq('id', chain.id);
      if (cleanup.error) throw new Error(`Could not create the first step: ${stepResult.error.message}. The empty chain could not be removed: ${cleanup.error.message}`);
      throw new Error(`Could not create the first step: ${stepResult.error.message}`);
    }
  }
  revalidatePath('/chains');
  redirect(`/chains?chain=${encodeURIComponent(chain.id)}&panel=chains&refresh=${Date.now()}`);
}
export async function updateChain(form: FormData) { const { supabase } = await requireSuperadmin(); const id = text(form, 'id'); const name = text(form, 'name'); if (!id) throw new Error('Prompt chain ID is required.'); if (!name) throw new Error('Enter a name for the prompt chain.'); const result = await supabase.from('prompt_chains').update({ name, description: text(form,'description'), active: form.get('active') === 'on' }).eq('id', id); await fail(result); revalidatePath('/chains'); }
export async function deleteChain(form: FormData) { const { supabase } = await requireSuperadmin(); const id = text(form, 'id'); if (!id) throw new Error('Prompt chain ID is required.'); const result = await supabase.from('prompt_chains').delete().eq('id', id); await fail(result); revalidatePath('/chains'); }
export async function deleteRun(form: FormData) { const { supabase } = await requireSuperadmin(); const id = text(form, 'id'); if (!id) throw new Error('Chain run ID is required.'); const { data: run, error: lookupError } = await supabase.from('prompt_chain_runs').select('chain_id').eq('id', id).maybeSingle(); if (lookupError) throw new Error(`Unable to find chain run: ${lookupError.message}`); if (!run) throw new Error('Chain run not found.'); const result = await supabase.from('prompt_chain_runs').delete().eq('id', id); await fail(result); revalidatePath('/chains'); revalidatePath(`/chains/runs/${id}`); redirect(`/chains?chain=${encodeURIComponent(run.chain_id)}&panel=runs&refresh=${Date.now()}`); }
export async function createStep(form: FormData) { const { supabase } = await requireSuperadmin(); const chainId = text(form,'chain_id'); const name = text(form, 'name'); const prompt = text(form, 'prompt'); if (!chainId) throw new Error('Prompt chain ID is required.'); if (!name || !prompt) throw new Error('Enter both a step name and prompt.'); const { data: last, error: lastError } = await supabase.from('prompt_chain_steps').select('step_order').eq('chain_id', chainId).order('step_order', { ascending: false }).limit(1).maybeSingle(); if (lastError) throw new Error(lastError.message); const result = await supabase.from('prompt_chain_steps').insert({ chain_id: chainId, step_order: (last?.step_order ?? 0) + 1, name, prompt }); await fail(result); revalidatePath('/chains'); }
export async function updateStep(form: FormData) { const { supabase } = await requireSuperadmin(); const id = text(form, 'id'); const name = text(form, 'name'); const prompt = text(form, 'prompt'); if (!id) throw new Error('Chain step ID is required.'); if (!name || !prompt) throw new Error('Enter both a step name and prompt.'); const result = await supabase.from('prompt_chain_steps').update({ name, prompt }).eq('id', id); await fail(result); revalidatePath('/chains'); }
export async function deleteStep(form: FormData) { const { supabase } = await requireSuperadmin(); const chainId = text(form,'chain_id'); const id = text(form, 'id'); if (!chainId || !id) throw new Error('Prompt chain and step IDs are required.'); const result = await supabase.from('prompt_chain_steps').delete().eq('id', id).eq('chain_id', chainId); await fail(result); await normalize(supabase, chainId); revalidatePath('/chains'); }
export async function moveStep(form: FormData) { const { supabase } = await requireSuperadmin(); const chainId = text(form,'chain_id'); const id = text(form,'id'); const direction = text(form,'direction') === 'up' ? -1 : 1; const { data: steps, error } = await supabase.from('prompt_chain_steps').select('id, step_order').eq('chain_id', chainId).order('step_order'); if (error) throw new Error(error.message); const index = steps.findIndex((step) => step.id === id); const target = index + direction; if (index >= 0 && target >= 0 && target < steps.length) { const current = steps[index]; const swap = steps[target]; await fail(await supabase.from('prompt_chain_steps').update({ step_order: 1000000 + index }).eq('id', current.id)); await fail(await supabase.from('prompt_chain_steps').update({ step_order: 1000000 + target }).eq('id', swap.id)); await fail(await supabase.from('prompt_chain_steps').update({ step_order: swap.step_order }).eq('id', current.id)); await fail(await supabase.from('prompt_chain_steps').update({ step_order: current.step_order }).eq('id', swap.id)); } revalidatePath('/chains'); }
export async function reorderStep(form: FormData) { const { supabase } = await requireSuperadmin(); const chainId = text(form,'chain_id'); const id = text(form,'id'); const requestedOrder = Number(form.get('target_order')); if (!chainId || !id) throw new Error('Prompt chain and step IDs are required.'); const { data: steps, error } = await supabase.from('prompt_chain_steps').select('id').eq('chain_id', chainId).order('step_order'); if (error) throw new Error(error.message); const currentIndex = steps.findIndex((step) => step.id === id); if (currentIndex < 0 || !Number.isInteger(requestedOrder) || requestedOrder < 1 || requestedOrder > steps.length) throw new Error('Invalid step order.'); const targetIndex = requestedOrder - 1; if (targetIndex !== currentIndex) { const reordered = [...steps]; const [selected] = reordered.splice(currentIndex, 1); reordered.splice(targetIndex, 0, selected); for (const [index, step] of reordered.entries()) await fail(await supabase.from('prompt_chain_steps').update({ step_order: 1000000 + index }).eq('id', step.id)); for (const [index, step] of reordered.entries()) await fail(await supabase.from('prompt_chain_steps').update({ step_order: index + 1 }).eq('id', step.id)); } revalidatePath('/chains'); }
async function normalize(supabase: Awaited<ReturnType<typeof requireSuperadmin>>['supabase'], chainId: string) { const { data, error } = await supabase.from('prompt_chain_steps').select('id').eq('chain_id', chainId).order('step_order'); if (error) throw new Error(error.message); for (const [index, step] of (data ?? []).entries()) await fail(await supabase.from('prompt_chain_steps').update({ step_order: index + 1 }).eq('id', step.id)); }
export async function runChain(form: FormData) {
  const { supabase, user } = await requireSuperadmin();
  let storagePath: string | null = null;
  const chainId = text(form, 'chain_id');
  let runId: string | null = null;
  let stage: 'validation' | 'setup' | 'execution' | 'saving' = 'validation';
  let llm: Llm = 'openai';

  try {
    const input = text(form, 'input');
    llm = text(form, 'llm') as Llm;
    const uploaded = form.get('media_file');
    let mediaUrl = text(form, 'media_url');

    if (llm !== 'openai' && llm !== 'gemini') throw new Error('Select a supported LLM.');
    if (!chainId) throw new Error('Select a prompt chain.');
    if (!(uploaded instanceof File && uploaded.size > 0) && !mediaUrl) {
      throw new Error('Add a picture: upload an image or enter a hosted image URL.');
    }
    if (mediaUrl) {
      try {
        const url = new URL(mediaUrl);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      } catch {
        throw new Error('Image URL must be a valid HTTP or HTTPS URL.');
      }
    }
    if (uploaded instanceof File && uploaded.size > 0) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(uploaded.type)) {
        throw new Error('Please upload a JPG, PNG, GIF, or WebP image.');
      }
      if (uploaded.size > 10 * 1024 * 1024) throw new Error('Images must be 10 MB or smaller.');
    }

    stage = 'setup';
    const { data: steps, error } = await supabase
      .from('prompt_chain_steps')
      .select('name, prompt, step_order')
      .eq('chain_id', chainId)
      .order('step_order');
    if (error) throw new Error(`Unable to load chain steps: ${error.message}`);
    if (!steps?.length) throw new Error('Add at least one step before generating.');

    if (uploaded instanceof File && uploaded.size > 0) {
      const extension = uploaded.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const imagePath = `prompt-chain-${user.id}-${crypto.randomUUID()}.${extension}`;
      const upload = await supabase.storage.from('images').upload(imagePath, uploaded, { contentType: uploaded.type, upsert: false });
      if (upload.error) throw new Error(`Could not upload image: ${upload.error.message}`);
      storagePath = imagePath;
      mediaUrl = supabase.storage.from('images').getPublicUrl(imagePath).data.publicUrl;
    }

    stage = 'execution';
    const stepOutputs: { name: string; prompt: string; output: string }[] = [];
    let previousOutput = input || 'No input provided';
    for (const step of steps) {
      const stepOutput = await generateWithLlm(llm, step.prompt, previousOutput, mediaUrl);
      if (!stepOutput) throw new Error(`The selected LLM returned no output for step "${step.name}".`);
      previousOutput = stepOutput;
      stepOutputs.push({ name: step.name, prompt: step.prompt, output: stepOutput });
    }

    stage = 'saving';
    let result = await supabase.from('prompt_chain_runs').insert({
      chain_id: chainId,
      input,
      output: previousOutput,
      step_outputs: stepOutputs,
      media_url: mediaUrl || null,
      media_type: 'image',
      created_by: user.id,
    }).select('id').single();
    if (result.error?.message.includes('step_outputs') || result.error?.message.includes('media_url') || result.error?.message.includes('media_type')) {
      result = await supabase.from('prompt_chain_runs').insert({ chain_id: chainId, input, output: previousOutput, created_by: user.id }).select('id').single();
    }
    await fail(result);
    if (!result.data) throw new Error('The chain finished but its run could not be saved.');
    runId = result.data.id;
  } catch (caught) {
    const detail = caught instanceof Error ? caught.message : 'Unknown generation error.';
    const timedOut = caught instanceof Error && (caught.name === 'TimeoutError' || caught.name === 'AbortError' || /timed out|timeout|did not respond within \d+ seconds/i.test(detail));
    const message = stage === 'execution'
      ? timedOut
        ? llm === 'gemini' && /image/i.test(detail)
          ? 'Gemini timed out while loading the image. Try a smaller picture or a different image URL.'
          : `${llm === 'gemini' ? 'Gemini' : 'OpenAI'} did not respond in time. Try again, use a smaller image, or switch LLM.`
        : `Prompt chain execution failed: ${detail}`
      : stage === 'saving' ? `Could not save the completed chain run: ${detail}` : detail;
    if (storagePath) {
      try {
        const cleanup = await supabase.storage.from('images').remove([storagePath]);
        if (cleanup.error) return { error: `${message} The uploaded image could not be removed: ${cleanup.error.message}` };
      } catch (cleanupError) {
        const cleanupMessage = cleanupError instanceof Error ? cleanupError.message : 'Unknown cleanup error.';
        return { error: `${message} The uploaded image could not be removed: ${cleanupMessage}` };
      }
    }
    return { error: message };
  }

  revalidatePath('/chains');
  if (runId) revalidatePath(`/chains/runs/${runId}`);
  redirect(`/chains?chain=${encodeURIComponent(chainId)}&panel=runs&refresh=${Date.now()}`);
}
