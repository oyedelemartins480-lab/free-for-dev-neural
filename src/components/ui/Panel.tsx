'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { githubAnchor, graph, lobeColor } from '../../lib/graph';
import { useStore } from '../../lib/store';
import { IBack, ICheck, IClose, ICopy, IExternal, IGithub, INext, IStar } from './icons';

/** Service detail: side panel on desktop, bottom sheet on phones. */
export function Panel() {
  const selected = useStore((s) => s.selected);
  const theme = useStore((s) => s.theme);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 719px)');
    const on = () => setMobile(mq.matches); on();
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, []);

  return (
    <AnimatePresence>
      {selected !== null && (
        <motion.aside
          key="panel"
          className="panel glass"
          role="dialog"
          aria-modal="false"
          aria-labelledby="panel-title"
          initial={mobile ? { y: '100%' } : { x: 40, opacity: 0 }}
          animate={mobile ? { y: 0 } : { x: 0, opacity: 1 }}
          exit={mobile ? { y: '100%' } : { x: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 38, mass: 0.9 }}
          drag={mobile ? 'y' : false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.6 }}
          onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) useStore.getState().select(null); }}
          style={{ ['--lobe' as string]: lobeColor(graph.categories[graph.services[selected].cat].lobe, theme) }}
        >
          <PanelBody i={selected} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function PanelBody({ i }: { i: number }) {
  const s = graph.services[i];
  const c = graph.categories[s.cat];
  const lobe = graph.lobes[c.lobe];
  const { select, step, focusCategory, toggleStack } = useStore.getState();
  const inStack = useStore((st) => st.stack.includes(i));
  const theme = useStore((st) => st.theme);
  const siblings = graph.siblings[i];
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { setCopied(false); }, [i]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(s.url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { setCopied(false); }
  };

  return (
    <div className="panel-inner">
      <div className="grabber" aria-hidden />
      <div className="panel-top">
        <button type="button" className="crumb-chip" onClick={() => { select(null); focusCategory(c.i); }}>
          <span className="dot" style={{ background: 'var(--lobe)' }} />{c.short}
        </button>
        <button ref={closeRef} type="button" className="icon-btn" onClick={() => select(null)} aria-label="Close details"><IClose /></button>
      </div>

      <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="panel-content">
        <p className="eyebrow">{lobe.name}</p>
        <h2 id="panel-title" className="panel-title">{s.name}</h2>
        <p className="panel-host">{s.host}</p>

        <section className="panel-sec">
          <h3 className="sec-label">Free tier</h3>
          <p className="panel-desc">{s.desc || 'Listed on free-for.dev — open the site for the current free tier limits.'}</p>
        </section>

        <div className="chips tags">
          <span className="chip tag lobe-tag">{c.short}</span>
          {s.tags.slice(0, 4).map((t) => <span key={t} className="chip tag">{t}</span>)}
        </div>

        <a className="btn primary" href={s.url} target="_blank" rel="noopener noreferrer">
          Visit {s.host.length > 26 ? 'site' : s.host}<IExternal width={18} height={18} />
        </a>
        <button type="button" className={`btn stack-btn ${inStack ? 'on' : ''}`} onClick={() => toggleStack(i)} aria-pressed={inStack}>
          <IStar filled={inStack} width={18} height={18} />{inStack ? 'In my stack' : 'Add to my stack'}
        </button>
        <div className="row-2">
          <button type="button" className="btn ghost" onClick={copy} aria-live="polite">
            {copied ? <><ICheck width={18} height={18} />Copied</> : <><ICopy width={18} height={18} />Copy link</>}
          </button>
          <a className="btn ghost" href={githubAnchor(c)} target="_blank" rel="noopener noreferrer"><IGithub width={18} height={18} />On free-for.dev</a>
        </div>
        {siblings.length > 0 && (
          <section className="panel-sec also">
            <h3 className="sec-label">Also listed in</h3>
            <div className="chips">
              {siblings.map((o) => {
                const oc = graph.categories[graph.services[o].cat];
                return (
                  <button key={o} type="button" className="chip rel" onClick={() => select(o)}>
                    <span className="dot" style={{ background: lobeColor(oc.lobe, theme) }} />{oc.short}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        <p className="fine muted">Free tiers change. Check the provider’s pricing page before you build on it.</p>
      </motion.div>

      <nav className="panel-nav" aria-label={`More in ${c.short}`}>
        <button type="button" className="icon-btn" onClick={() => step(-1)} aria-label="Previous service"><IBack /></button>
        <span className="muted tnum">{s.local + 1} of {c.count} in {c.short}</span>
        <button type="button" className="icon-btn" onClick={() => step(1)} aria-label="Next service"><INext /></button>
      </nav>
    </div>
  );
}
