import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, LoaderCircle, Sparkles, Trash2, X } from 'lucide-react';
import { parseSceneText, validateImportedScenes, type ImportedScene } from '../../shared/scene-import.mjs';
import type { Scene } from './sheet';
import { createEntryId } from './sheet';

export default function SceneImporter({ remaining, onAdd }: {
  remaining: number;
  onAdd: (scenes: Scene[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [drafts, setDrafts] = useState<ImportedScene[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const pasteInput = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { if (open && !drafts) pasteInput.current?.focus(); }, [open, drafts]);
  useEffect(() => { if (drafts) reviewHeading.current?.focus(); }, [drafts !== null]);

  function close() {
    generation.current++;
    controller.current?.abort();
    setBusy(false);
    setOpen(false);
    setError('');
    setDrafts(null);
    trigger.current?.focus();
  }

  async function extract(ai: boolean) {
    if (!text.trim()) { setError('Paste your scene notes first.'); return; }
    setError('');
    setNotice('');
    const current = ++generation.current;
    if (!ai) {
      try { setDrafts(parseSceneText(text)); }
      catch (problem) { setError(problem instanceof Error ? problem.message : 'This list could not be read.'); }
      return;
    }
    setBusy(true);
    controller.current?.abort();
    const requestController = new AbortController();
    controller.current = requestController;
    const timeout = window.setTimeout(() => requestController.abort(), 30000);
    try {
      const response = await fetch('/api/import-scenes', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }), signal: requestController.signal,
      });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('The AI helper is unavailable. Check that the backend is running, or use “Parse simple list”.');
      }
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === 'object' && 'error' in result && typeof result.error === 'string' ? result.error : 'AI extraction is unavailable. Use “Parse simple list” instead.';
        throw new Error(message);
      }
      const scenes = validateImportedScenes(result);
      if (current === generation.current) setDrafts(scenes);
    } catch (problem) {
      if (current === generation.current) setError(requestController.signal.aborted ? 'The request took too long. Try again or parse a simple list.' : problem instanceof Error ? problem.message : 'AI extraction is unavailable. Try parsing a simple list.');
    } finally {
      window.clearTimeout(timeout);
      if (current === generation.current) setBusy(false);
    }
  }

  function edit(index: number, key: keyof ImportedScene, value: string) {
    setDrafts(rows => rows?.map((row, i) => i === index ? { ...row, [key]: value } : row) || null);
    setError('');
  }

  function confirm() {
    try {
      const scenes = validateImportedScenes({ scenes: drafts });
      if (scenes.length > remaining) { setError(`There is room for ${remaining} more scenes. Remove a few from this import.`); return; }
      onAdd(scenes.map(scene => ({ ...scene, id: createEntryId() })));
      close();
      setText('');
      setNotice(`${scenes.length} ${scenes.length === 1 ? 'scene added' : 'scenes added'}. Your existing scenes are still here.`);
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Check the scene details before adding them.'); }
  }

  return <div className="scene-importer">
    <button className="import-trigger" ref={trigger} aria-expanded={open} aria-controls="scene-import-panel" disabled={remaining === 0} onClick={() => { open ? close() : setOpen(true); setNotice(''); }}><Sparkles size={15} /> Paste scene list <span>AI helper</span></button>
    {notice && <p className="import-success" role="status"><Check size={14} />{notice}</p>}
    {open && <section className="import-panel" id="scene-import-panel" aria-label="Paste scene list">
      <div className="import-heading"><h3 ref={reviewHeading} tabIndex={-1}>{drafts ? 'A quick check before we add them.' : 'From scene notes to a plan.'}</h3><button className="icon-button" aria-label="Close scene helper" onClick={close}><X size={17} /></button></div>
      {drafts ? <>
        <p className="import-description">Review the details below. Missing times stay TBC. These scenes will be added to your existing list.</p>
        <div className="import-review-list">{drafts.map((scene, index) => <div className="import-review-row" key={index}>
          <label className="field"><span>Scene</span><input aria-label={`Import scene ${index + 1} number`} value={scene.number} maxLength={30} placeholder="01" onChange={e => edit(index, 'number', e.target.value)} /></label>
          <label className="field import-review-description"><span>Description</span><textarea rows={2} aria-label={`Import scene ${index + 1} description`} value={scene.description} maxLength={300} onChange={e => edit(index, 'description', e.target.value)} /></label>
          <label className="field"><span>Time</span><input type="time" aria-label={`Import scene ${index + 1} time`} value={scene.time} onChange={e => edit(index, 'time', e.target.value)} /></label>
          <button className="icon-button delete-button" aria-label={`Remove imported scene ${index + 1}`} onClick={() => { setDrafts(rows => rows?.filter((_, i) => i !== index) || []); setError(''); }}><Trash2 size={16} /></button>
        </div>)}</div>
        {!drafts.length && <p className="import-description">No scenes left to add. Go back to paste another list.</p>}
        <div className="import-actions"><button className="import-back" onClick={() => { setDrafts(null); setError(''); }}><ArrowLeft size={14} /> Back to notes</button><button className="button primary" disabled={!drafts.length || drafts.length > remaining} onClick={confirm}><PlusLabel count={drafts.length} /></button></div>
        {drafts.length > remaining && <p className="import-error" role="alert">There is room for {remaining} more scenes. Remove a few before adding.</p>}
      </> : <>
        <p className="import-description">Paste your scene list, then review what we find.</p>
        <label className="field"><span className="visually-hidden">Scene notes</span><textarea ref={pasteInput} rows={5} value={text} maxLength={12000} disabled={busy} placeholder={'Scene 01 — A quiet morning at the diner, 8am\nScene 04 — Maya waits for an old friend, 9:30am\nScene 07 — The conversation that changes everything'} onChange={e => { setText(e.target.value); setError(''); }} /></label>
        <p className="import-privacy">AI extraction sends only these notes to Groq. Up to 50 scenes at a time.</p>
        <div className="import-actions"><button className="import-back" disabled={busy || !text.trim()} onClick={() => extract(false)}>Parse simple list</button><button className="button primary" disabled={busy || !text.trim()} onClick={() => extract(true)}>{busy ? <LoaderCircle className="spin" size={15} /> : <Sparkles size={15} />}{busy ? 'Reading scenes…' : 'Extract with AI'}</button></div>
        <p className="import-format">For a simple list: <code>01 | Description | 08:00</code>, one scene per line.</p>
      </>}
      {error && <p className="import-error" role="alert">{error}</p>}
      {busy && <span className="visually-hidden" role="status">Extracting your scenes. Please wait.</span>}
    </section>}
  </div>;
}

function PlusLabel({ count }: { count: number }) {
  return <>Add {count} {count === 1 ? 'scene' : 'scenes'}</>;
}
