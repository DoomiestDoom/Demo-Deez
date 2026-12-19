import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, List } from 'lucide-react';
import { scenes } from './controls';
import { SupportLink } from './SupportLink';
import { readPreference, writePreference } from './engine/preferences';
import { placeGuide } from './engine/guidePlacement';
import './guide.css';

type Mode = 'welcome' | 'tour' | 'changes' | null;
type Stop = {
  target: HTMLElement;
  title: string;
  hint: string;
  group: string;
  step?: number;
};

// The live HUD supplies the labels, availability and explanations. A control
// can be explored without adding another step to the short first-run path.
function readStops(hud: HTMLElement): Stop[] {
  const stops: Stop[] = [];
  for (const target of hud.querySelectorAll<HTMLElement>('[data-guide]')) {
    if (!target.getClientRects().length) continue;
    const title = (target.getAttribute('aria-label') || target.textContent || '')
      .trim()
      .replace(/ \(\d+\)$/, '');
    const group = target.closest('nav')?.getAttribute('aria-label') || 'Simulation';
    stops.push({
      title,
      target,
      group,
      hint: target.dataset.guide!,
      step: target.dataset.step ? Number(target.dataset.step) : undefined,
    });
    if (target.matches('.scene-select')) {
      for (const scene of scenes) {
        stops.push({
          target,
          title: scene.title + ' scene',
          hint: scene.description + '. Choose this scene from the scene menu.',
          group: 'Scenes',
        });
      }
    }
  }
  return stops;
}

// The current time and transient state (Play/Pause, fullscreen, sound) are
// not feature updates. Use the stable hint for controls with changing labels.
const signature = (s: Stop) =>
  JSON.stringify([s.target.hasAttribute('data-toggle-label') ? null : s.title, s.hint, !!s.step]);

export function useGuide(ready: boolean) {
  const hud = useRef<HTMLDivElement>(null);
  const [seen] = useState(() => readPreference('guide'));
  const [mode, setMode] = useState<Mode>(() => (!seen && !location.hash ? 'welcome' : null));
  const [changes, setChanges] = useState<string[]>([]);
  const baseline = useRef<string[]>([]);
  const interrupt = useCallback(() => setMode(null), []);

  useLayoutEffect(() => {
    if (!ready || !hud.current || location.hash || baseline.current.length) return;
    // Only compare normal launches, never a sandbox or a restored share.
    baseline.current = readStops(hud.current).map(signature);
    if (!seen) return;
    try {
      const previous = new Set<string>(JSON.parse(seen));
      setChanges(baseline.current.filter((key) => !previous.has(key)));
    } catch {
      // A damaged history should not force a returning visitor through the tour.
    }
  }, [ready, seen]);

  return useMemo(() => {
    const dismiss = () => {
      if (baseline.current.length) writePreference('guide', JSON.stringify(baseline.current));
      setChanges([]);
      interrupt();
    };
    const replay = (updates = false) => {
      // The Help panel unmounts. Restore focus to its persistent opener instead.
      hud.current?.querySelector<HTMLButtonElement>('.help')?.focus({ preventScroll: true });
      setMode(updates ? 'changes' : 'tour');
    };
    return {
      hud,
      mode,
      changes,
      updated: changes.length > 0,
      interrupt,
      dismiss,
      replay,
      start: () => setMode('tour'),
    };
  }, [mode, changes, interrupt]);
}

function useStops(hud: HTMLDivElement) {
  const [stops, setStops] = useState<Stop[]>([]);
  useLayoutEffect(() => {
    const update = () => setStops(readStops(hud));
    update();
    // Install availability, responsive visibility and playback state can
    // change while the dialog is open. Ignore clock ticks in the footer.
    const observer = new MutationObserver(update);
    observer.observe(hud, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-label', 'data-guide', 'data-step'],
    });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [hud]);
  return stops;
}

function useSpotlight(stop?: Stop) {
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector<HTMLButtonElement>('.guide-next')?.focus({ preventScroll: true });
    return () => el.close();
  }, []);

  useLayoutEffect(() => {
    if (!stop) return;
    const target = stop.target;
    const panel = card.current!;
    const ring = spot.current!;
    const frame = dialog.current!;
    const position = () => {
      const rect = target.getBoundingClientRect();
      const box = { left: rect.left - 4, right: rect.right + 4, top: rect.top - 4, bottom: rect.bottom + 4 };
      const style = getComputedStyle(frame);
      const bounds = {
        left: parseFloat(style.paddingLeft),
        right: frame.clientWidth - parseFloat(style.paddingRight),
        top: parseFloat(style.paddingTop),
        bottom: frame.clientHeight - parseFloat(style.paddingBottom),
      };
      const { left, top, side, maxHeight } = placeGuide(
        box,
        { width: panel.offsetWidth, height: panel.scrollHeight + 2 },
        bounds,
      );
      Object.assign(panel.style, { left: left + 'px', top: top + 'px', maxHeight: maxHeight + 'px' });
      ring.dataset.side = side;
      Object.assign(ring.style, {
        left: box.left + 'px',
        top: box.top + 'px',
        width: rect.width + 8 + 'px',
        height: rect.height + 8 + 'px',
      });
    };
    position();
    const sizes = new ResizeObserver(position);
    for (const el of [target, frame, panel, target.parentElement!]) sizes.observe(el);
    window.addEventListener('resize', position);
    return () => {
      sizes.disconnect();
      window.removeEventListener('resize', position);
    };
  }, [stop]);
  return { dialog, card, spot };
}

export const Guide = memo(function Guide({ guide }: { guide: ReturnType<typeof useGuide> }) {
  const stops = useStops(guide.hud.current!);
  const updates = guide.mode === 'changes' ? stops.filter((s) => guide.changes.includes(signature(s))) : [];
  const route = updates.length ? updates : stops.filter((s) => s.step).sort((a, b) => a.step! - b.step!);
  const [index, setIndex] = useState(0);
  const [extra, setExtra] = useState<Stop>();
  const current = Math.min(index, Math.max(0, route.length - 1));
  const welcome = guide.mode === 'welcome';
  const preview = extra && stops.find((s) => s.target === extra.target && s.title === extra.title);
  const stop = welcome ? undefined : (preview ?? route[current]);
  const { dialog, card, spot } = useSpotlight(stop);
  const last = current === route.length - 1;
  const view = (item: Stop) => {
    const step = route.indexOf(item);
    if (step >= 0) setIndex(step);
    setExtra(step < 0 ? item : undefined);
  };
  const next = () => {
    if (welcome) guide.start();
    else if (preview) setExtra(undefined);
    else if (last || !route.length) guide.dismiss();
    else setIndex(current + 1);
  };
  const back = () => {
    if (preview) setExtra(undefined);
    else setIndex(Math.max(0, current - 1));
  };
  useLayoutEffect(() => {
    card.current?.scrollTo(0, 0);
  }, [stop?.title]);
  const groups = Array.from(new Set(stops.map((s) => s.group)));
  return (
    <dialog
      ref={dialog}
      className={'guide' + (welcome ? ' welcome' : '')}
      aria-label="Orbitona tour"
      aria-describedby="guide-description"
      onCancel={(e) => {
        e.preventDefault();
        guide.dismiss();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.target instanceof HTMLSelectElement || e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Escape') {
          e.preventDefault();
          if (e.repeat) return;
          if (e.key === 'Escape') guide.dismiss();
          else if (e.key === 'ArrowRight') next();
          else if (!welcome) back();
        }
      }}
      onClick={(e) => {
        // Modal hit testing describes real controls without running them.
        if (welcome || e.target !== e.currentTarget) return;
        const item = stops.find(({ target }) => {
          const r = target.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        });
        if (item) view(item);
      }}
    >
      {stop && <div className="guide-spot" ref={spot} aria-hidden="true" />}
      <div className="guide-card" ref={card}>
        {welcome ? (
          <WelcomeArt />
        ) : (
          <div className="guide-head">
            <label>
              <List /> All controls <ChevronDown />
              <select
                aria-label="Tour stop"
                value={stop ? stops.indexOf(stop) : ''}
                onChange={(e) => view(stops[Number(e.target.value)])}
              >
                {groups.map((g) => (
                  <optgroup label={g} key={g}>
                    {stops.map((s, i) =>
                      s.group === g ? (
                        <option key={i} value={i}>
                          {s.title}
                        </option>
                      ) : null,
                    )}
                  </optgroup>
                ))}
              </select>
            </label>
            <button onClick={guide.dismiss}>Skip tour</button>
          </div>
        )}
        <div aria-live="polite" aria-atomic="true">
          <h2>{welcome ? 'Welcome to Orbitona' : stop?.title}</h2>
          <p id="guide-description">
            {welcome
              ? 'Learn to follow a planet, speed up time and explore other stars. During the tour, tap any control to see what it does.'
              : stop?.hint}
          </p>
        </div>
        <div className="guide-actions">
          {welcome ? (
            <button onClick={guide.dismiss}>Skip tour</button>
          ) : (
            <>
              <button
                className="guide-back"
                aria-label="Back"
                disabled={!preview && current === 0}
                onClick={back}
              >
                <ArrowLeft />
              </button>
              <span className="guide-count">
                {updates.length ? 'New · ' : ''}
                {current + 1} / {route.length}
              </span>
            </>
          )}
          <button className="guide-next" onClick={next}>
            {welcome ? 'Start tour' : preview ? 'Resume' : last ? 'Finish' : 'Next'}
            {!welcome && !preview && last ? <Check /> : <ArrowRight />}
          </button>
        </div>
        <SupportLink placement="tour" />
        {stop && (
          <div className="guide-track" aria-hidden="true">
            <i style={{ width: ((current + 1) * 100) / route.length + '%' }} />
          </div>
        )}
      </div>
    </dialog>
  );
});

function WelcomeArt() {
  return (
    <svg className="guide-art" aria-hidden="true" viewBox="0 0 180 110" fill="none">
      <defs>
        <radialGradient id="guide-planet" cx=".22" cy=".13" r=".86">
          <stop stopColor="#ffdaa1" />
          <stop offset=".33" stopColor="#f7a55e" />
          <stop offset=".66" stopColor="#a65032" />
          <stop offset=".84" stopColor="#3c2731" />
          <stop offset="1" stopColor="#131b2c" />
        </radialGradient>
      </defs>
      <g transform="rotate(-23 104 55)">
        <ellipse cx="104" cy="55" rx="94" ry="22" stroke="#bddefd" opacity=".21" />
        <ellipse cx="104" cy="55" rx="61" ry="13" stroke="#ffc383" strokeWidth="6" opacity=".6" />
        <circle cx="104" cy="55" r="32" fill="url(#guide-planet)" />
        <path d="M43 55a61 13 0 00122 0" stroke="#ffd398" strokeWidth="6" opacity=".86" />
        <path d="M35 55a69 16 0 00138 0" stroke="#f4c298" opacity=".65" />
        <circle cx="23" cy="66" r="4.5" fill="#c2dcee" />
      </g>
      <path d="M57 16v10m-5-5h10M148 81v6m-3-3h6" stroke="#f9d9ac" strokeWidth="1.4" />
    </svg>
  );
}
