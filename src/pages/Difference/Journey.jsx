import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronsDown, ArrowDown, ShoppingBag } from 'lucide-react';
import { CHAPTERS } from './differenceText';
import JourneyOrder from './JourneyOrder';
import './journey.css';

// "Field to atta" journey. A tall section with a sticky stage: scrolling through the section moves the drawing
// (the canvas engine in ./journey/) from 0 to 1 and shows the caption of the chapter it is in.
// People who prefer reduced motion (and the prerender, which runs that way) get a plain list of the chapters,
// each with one still picture. The engine is loaded only when the section comes near the screen.

const loadEngine = () => import('./journey/journeyAnim.js');

const REDUCED = '(prefers-reduced-motion: reduce)';
const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCED).matches;

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// After the drawing ends (p = 1) the section scrolls on for FIN stage heights more (see --dj-fin in journey.css):
// a pack lifts out of the van and the order panel comes in. q is the progress through that part.
const FIN = 1.4;
const ORDER = CHAPTERS.length; // index of the extra "Order" step in the dots
function scrollGeometry(sectionH, stageH) {
  const range = Math.max(0, sectionH - stageH);
  const fin = Math.min(range * 0.4, stageH * FIN);
  return { range, fin, jr: range - fin };
}
const chapterAt = (p) => {
  for (let i = CHAPTERS.length - 1; i > 0; i -= 1) if (p >= CHAPTERS[i].p0) return i;
  return 0;
};

// Move keyboard focus to the section after the journey and scroll it into view.
function jumpTo(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
  return true;
}

function CaptionText({ chapter, index, lang, text, className }) {
  const t = chapter[lang];
  return (
    <>
      <p className={`${className}-meta`}>
        <span className={`${className}-num`}>
          <span className="sr-only">{text.stepWord} </span>
          {index + 1} / {CHAPTERS.length}
        </span>
        <span className={`${className}-step`}>{t.step}</span>
      </p>
      <h3 className={`${className}-title`}>{t.title}</h3>
      <p className={`${className}-body`}>{t.body}</p>
    </>
  );
}

function JourneyScroll({ lang, text, afterId, onFail }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const barRef = useRef(null);
  const hintRef = useRef(null);
  const animRef = useRef(null);
  const finRef = useRef(null);
  const slotRef = useRef(null);
  const packRef = useRef(null);
  const pRef = useRef(0);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);

  // The pack flies from the van's load (the engine tells where that is on screen) to its place in the order panel,
  // growing on the way, with a little lift and a turn.
  const flyPack = useCallback((q) => {
    const pack = packRef.current;
    const slot = slotRef.current;
    const stage = stageRef.current;
    if (!pack || !slot || !stage) return;
    if (q <= 0) {
      pack.style.opacity = '0';
      return;
    }
    const e = easeInOut(clamp01((q - 0.03) / 0.42));
    const st = stage.getBoundingClientRect();
    const sr = slot.getBoundingClientRect();
    if (!sr.width) return;
    const fx = sr.left - st.left + sr.width / 2;
    const fy = sr.top - st.top + sr.height / 2;
    const a = animRef.current && animRef.current.anchor ? animRef.current.anchor() : null;
    const ax = a ? a.x : st.width * 0.72;
    const ay = a ? a.y : st.height * 0.82;
    const s0 = a ? Math.min(0.6, Math.max(0.03, (46 * a.unit) / sr.width)) : 0.08;
    const lift = Math.sin(Math.PI * e) * st.height * 0.1;
    const x = ax + (fx - ax) * e;
    const y = ay + (fy - ay) * e - lift;
    const sc = s0 + (1 - s0) * e;
    pack.style.transform = `translate(${(x - fx).toFixed(1)}px, ${(y - fy).toFixed(1)}px) scale(${sc.toFixed(4)}) rotate(${(-12 * (1 - e)).toFixed(2)}deg)`;
    pack.style.opacity = String(Math.min(1, q / 0.04));
  }, []);

  // p = 0 when the stage first sticks under the header, 1 when the drawing ends; then q runs 0 → 1 through the
  // order panel, and the stage lets go at the end of the section.
  const update = useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const s = section.getBoundingClientRect();
    const t = stage.getBoundingClientRect();
    const { fin, jr } = scrollGeometry(s.height, t.height);
    const y = t.top - s.top;
    const p = jr > 0 ? clamp01(y / jr) : 0;
    const q = fin > 0 ? clamp01((y - jr) / fin) : 0;
    pRef.current = p;
    if (animRef.current) {
      animRef.current.setProgress(p);
      if (animRef.current.setPaused) animRef.current.setPaused(q > 0.45);
    }
    if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    if (hintRef.current) hintRef.current.classList.toggle('is-gone', p >= 0.02);
    stage.style.setProperty('--fq', q.toFixed(4));
    stage.classList.toggle('is-fin', q > 0.12);
    const fe = finRef.current;
    if (fe) {
      const on = q > 0.5;
      if (fe.classList.contains('is-on') !== on) {
        fe.classList.toggle('is-on', on);
        fe.inert = !on;
      }
    }
    flyPack(q);
    const i = q > 0.12 ? ORDER : chapterAt(p);
    if (i !== activeRef.current) {
      activeRef.current = i;
      setActive(i);
    }
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); });
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [update]);

  // The order panel cannot be reached with the keyboard until it is on screen.
  useEffect(() => {
    if (finRef.current && !finRef.current.classList.contains('is-on')) finRef.current.inert = true;
  }, []);

  // Load and start the engine when the section is about one screen away.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    let cancelled = false;
    let io;
    const start = () => {
      loadEngine()
        .then((mod) => {
          if (cancelled || !hostRef.current) return;
          animRef.current = mod.mount(hostRef.current, {});
          animRef.current.setProgress(pRef.current);
          section.classList.add('is-ready');
        })
        .catch((err) => {
          if (cancelled) return;
          console.warn('Journey animation could not start; showing the list instead.', err);
          onFail();
        });
    };
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      }, { rootMargin: '100% 0px 100% 0px' });
      io.observe(section);
    } else {
      start();
    }
    return () => {
      cancelled = true;
      if (io) io.disconnect();
      if (animRef.current) {
        animRef.current.destroy();
        animRef.current = null;
      }
      section.classList.remove('is-ready');
    };
  }, [onFail]);

  // Scroll so the drawing lands just inside chapter i (or, for the last dot, on the order panel).
  const goTo = (i) => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const { fin, jr } = scrollGeometry(section.offsetHeight, stage.offsetHeight);
    let y;
    if (i >= ORDER) {
      y = jr + fin * 0.75;
    } else {
      const ch = CHAPTERS[i];
      y = Math.min(ch.p0 + 0.015, (ch.p0 + ch.p1) / 2) * jr;
    }
    const stickTop = parseFloat(getComputedStyle(stage).top) || 0;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(sectionTop - stickTop + y), behavior: 'smooth' });
  };

  return (
    <section
      className="dj"
      id="journey"
      ref={sectionRef}
      aria-labelledby="dj-title"
      style={{ '--dj-n': CHAPTERS.length }}
    >
      <h2 id="dj-title" className="sr-only">{text.journeyTitle}</h2>
      <div className="dj-stage" ref={stageRef}>
        <a
          className="dj-skip"
          href={`#${afterId}`}
          onClick={(e) => { if (jumpTo(afterId)) e.preventDefault(); }}
        >
          {text.skip} <ArrowDown size={15} aria-hidden="true" />
        </a>

        <div className="dj-host" ref={hostRef} aria-hidden="true" />

        <div className="dj-bar" aria-hidden="true"><span ref={barRef} /></div>

        <ol className="dj-caps">
          {CHAPTERS.map((ch, i) => (
            <li key={ch.id} className={`dj-cap${i === active ? ' is-active' : ''}`}>
              <CaptionText chapter={ch} index={i} lang={lang} text={text} className="dj-cap" />
            </li>
          ))}
        </ol>

        <div className="dj-hint" ref={hintRef} aria-hidden="true">
          <span>{text.scrollHint}</span>
          <ChevronsDown size={20} />
        </div>

        <div className="dj-dots" role="group" aria-label={text.journeyTitle}>
          {CHAPTERS.map((ch, i) => (
            <button
              key={ch.id}
              type="button"
              className={`dj-dot${i === active ? ' is-active' : ''}${i < active ? ' is-done' : ''}`}
              aria-label={`${text.stepWord} ${i + 1}: ${ch[lang].step}`}
              aria-current={i === active ? 'step' : undefined}
              onClick={() => goTo(i)}
            >
              <span className="dj-dot-mark" aria-hidden="true" />
              <span className="dj-dot-label" aria-hidden="true">{ch[lang].step}</span>
            </button>
          ))}
          <button
            type="button"
            className={`dj-dot dj-dot--order${active === ORDER ? ' is-active' : ''}`}
            aria-label={text.order.title}
            aria-current={active === ORDER ? 'step' : undefined}
            onClick={() => goTo(ORDER)}
          >
            <ShoppingBag size={15} aria-hidden="true" />
            <span className="dj-dot-label" aria-hidden="true">{text.order.dot}</span>
          </button>
        </div>

        <JourneyOrder lang={lang} text={text} mode="scroll" finRef={finRef} slotRef={slotRef} packRef={packRef} />
      </div>
    </section>
  );
}

// The same chapters as a list of cards, each with one finished frame of the drawing.
function JourneyList({ lang, text, stills }) {
  const listRef = useRef(null);
  const [noPictures, setNoPictures] = useState(!stills);

  useEffect(() => {
    const list = listRef.current;
    if (!list || noPictures) return undefined;
    const canvases = Array.from(list.querySelectorAll('canvas[data-p]'));
    let cancelled = false;
    let engine;
    let queue = Promise.resolve();
    const drawnWidth = new Map();

    // One picture at a time, so the page stays responsive while they are drawn.
    const draw = (cv) => {
      engine = engine || loadEngine();
      queue = queue
        .then(() => engine)
        .then((mod) => {
          if (cancelled || !cv.isConnected) return undefined;
          drawnWidth.set(cv, cv.clientWidth);
          return mod.renderStill(cv, Number(cv.dataset.p));
        })
        .catch((err) => {
          if (cancelled) return;
          console.warn('Journey pictures could not be drawn.', err);
          setNoPictures(true);
        });
    };

    let io;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            draw(e.target);
          }
        });
      }, { rootMargin: '50% 0px 50% 0px' });
      canvases.forEach((cv) => io.observe(cv));
    } else {
      canvases.forEach(draw);
    }

    // Draw again at the new size when the window is resized.
    let timer = 0;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        drawnWidth.forEach((w, cv) => { if (Math.abs(cv.clientWidth - w) > 8) draw(cv); });
      }, 250);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      if (io) io.disconnect();
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [noPictures]);

  return (
    <section className="dj-list" id="journey" aria-labelledby="dj-title">
      <div className="container">
        <h2 id="dj-title" className="sr-only">{text.journeyTitle}</h2>
        <ol className="dj-items" ref={listRef}>
          {CHAPTERS.map((ch, i) => (
            <li key={ch.id} className={`dj-item${noPictures ? ' dj-item--text' : ''}`}>
              {!noPictures && (
                <div className="dj-item-pic">
                  <canvas className="dj-still" data-p={ch.still} aria-hidden="true" />
                </div>
              )}
              <div className="dj-item-text">
                <CaptionText chapter={ch} index={i} lang={lang} text={text} className="dj-item" />
              </div>
            </li>
          ))}
        </ol>
        <JourneyOrder lang={lang} text={text} mode="static" />
      </div>
    </section>
  );
}

const Journey = ({ lang, text, afterId }) => {
  const [reduced, setReduced] = useState(prefersReduced);
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);

  // Follow the reduced-motion setting if it changes while the page is open.
  useEffect(() => {
    const mq = window.matchMedia?.(REDUCED);
    if (!mq || !mq.addEventListener) return undefined;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (reduced || failed) return <JourneyList lang={lang} text={text} stills={!failed} />;
  return <JourneyScroll lang={lang} text={text} afterId={afterId} onFail={onFail} />;
};

export default Journey;
