'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { graph, lobeColor, stackMarkdown } from '../../lib/graph';
import { useStore } from '../../lib/store';
import { ICheck, IClose, ICopy, IDice, IStar, ITrash } from './icons';

/** "My stack": the free services you starred, grouped by category, exportable as Markdown. */
export function StackView() {
  const stack = useStore((s) => s.stack);
  const theme = useStore((s) => s.theme);
  const webgl = useStore((s) => s.webgl);
  const { setStackOpen, toggleStack, select, setStack, surprise } = useStore.getState();
  const [copied, setCopied] = useState(false);
  const [undo, setUndo] = useState<number[] | null>(null);

  const byCat = new Map<number, number[]>();
  stack.forEach((i) => { const c = graph.services[i].cat; byCat.set(c, [...(byCat.get(c) ?? []), i]); });
  const groups = [...byCat.entries()].sort((a, b) => a[0] - b[0]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(stackMarkdown(stack)); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  };
  const clear = () => {
    setUndo(stack); setStack([]);
    try { localStorage.setItem('ffd-stack', '[]'); } catch { /* storage blocked */ }
  };
  const restore = () => {
    if (!undo) return; setStack(undo);
    try { localStorage.setItem('ffd-stack', JSON.stringify(undo.map((x) => graph.services[x].url))); } catch { /* storage blocked */ }
    setUndo(null);
  };

  return (
    <motion.div className="list-view" role="dialog" aria-modal="true" aria-labelledby="stack-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <div className="list-inner">
        <header className="list-head">
          <div>
            <h2 id="stack-title" className="list-title">My free stack</h2>
            <p className="muted tnum">{stack.length} {stack.length === 1 ? 'service' : 'services'} across {groups.length} {groups.length === 1 ? 'category' : 'categories'} · saved in this browser</p>
          </div>
          <div className="list-head-actions">
            <button type="button" className="icon-btn" onClick={() => setStackOpen(false)} aria-label="Close my stack"><IClose /></button>
          </div>
        </header>

        {stack.length === 0 ? (
          <div className="stack-empty">
            <IStar width={28} height={28} />
            <p className="stack-empty-t">{undo ? 'Stack cleared.' : 'Your stack is empty'}</p>
            <p className="muted">Open any free tier and tap <b>Add to my stack</b>. Pick a host, a database, auth and email, then copy the whole stack as Markdown for your project’s README.</p>
            <div className="cat-actions center">
              {undo && <button type="button" className="btn ghost sm" onClick={restore}>Undo</button>}
              <button type="button" className="btn ghost sm" onClick={() => { setStackOpen(false); surprise(); }}><IDice width={18} height={18} />Surprise me</button>
            </div>
          </div>
        ) : (
          <>
            <div className="stack-actions">
              <button type="button" className="btn primary" style={{ ['--lobe' as string]: 'var(--accent)' }} onClick={copy} aria-live="polite">
                {copied ? <><ICheck width={18} height={18} />Copied as Markdown</> : <><ICopy width={18} height={18} />Copy stack as Markdown</>}
              </button>
              <button type="button" className="btn ghost" onClick={clear}><ITrash width={18} height={18} />Clear</button>
            </div>
            {groups.map(([c, ids]) => {
              const cat = graph.categories[c];
              return (
                <section key={c} className="list-lobe" style={{ ['--lobe' as string]: lobeColor(cat.lobe, theme) }}>
                  <h3 className="list-lobe-h"><span className="dot lg" style={{ background: 'var(--lobe)' }} />{cat.name}</h3>
                  <ul className="list-svcs boxed">
                    {ids.map((i) => {
                      const s = graph.services[i];
                      return (
                        <li key={i} className="stack-row">
                          <button type="button" className="list-svc" onClick={() => { select(i); if (webgl) setStackOpen(false); }}>
                            <span className="list-svc-top"><span className="list-svc-name">{s.name}</span><span className="muted list-svc-host">{s.host}</span></span>
                            <span className="list-svc-desc">{s.desc}</span>
                          </button>
                          <button type="button" className="icon-btn" onClick={() => toggleStack(i)} aria-label={`Remove ${s.name} from my stack`}><IClose /></button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </div>
    </motion.div>
  );
}
