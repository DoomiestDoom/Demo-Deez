import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Link2, RotateCcw, X } from 'lucide-react';
import { destinationLabel, type TourDestination } from './engine/tourCatalog';
import { postcardTimes } from './engine/tourCamera';
import type { DiscoveryScene } from './engine/tourScene';
import {
  drawPostcard, formats, messageLimit, postcardBlob, postcardName, type Format,
} from './engine/postcard';
import { postcardUrl, type SharedPostcard } from './engine/postcardShare';
import './postcard.css';

type Plate = { frame: ImageData; logo: HTMLImageElement; seconds: number };

function FramePicker({
  scene, times, selected, choose, format, ready,
}: {
  scene: DiscoveryScene;
  times: number[];
  selected: number;
  choose: (index: number) => void;
  format: Format;
  ready: boolean;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [width, height] = formats[format];
  const scale = 0.2;
  // Give the full-size preview priority. Spread the small readbacks over
  // separate frames and reuse them across selections and caption edits.
  useEffect(() => {
    if (!ready) return;
    const tiles = strip.current!.querySelectorAll('canvas');
    let index = 0;
    const draw = () => {
      try {
        const image = scene.capture(width, height, times[index], scene.skyMode, scale);
        if (image) tiles[index].getContext('2d')?.putImageData(image, 0, 0);
      } catch {
        // The time labels still work if a thumbnail cannot be drawn.
      }
      if (++index < times.length) raf = requestAnimationFrame(draw);
    };
    let raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [scene, width, height, times, ready]);

  return (
    <div className="card-frames" role="radiogroup" aria-label="Flyby frame" ref={strip}>
      {times.map((time, index) => (
        <label key={index}>
          <input
            type="radio"
            name="flyby-frame"
            aria-label={index === 0 ? 'Original frame' : time.toFixed(1) + ' seconds into flyby'}
            checked={selected === index}
            onChange={() => choose(index)}
          />
          <canvas width={width * scale} height={height * scale} aria-hidden="true" />
          <span>{index === 0 ? 'Original' : time.toFixed(1) + ' s'}</span>
        </label>
      ))}
    </div>
  );
}

function PostcardActions({ download, card }: { download: React.ReactNode; card: SharedPostcard }) {
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle');
  const link = postcardUrl(card);
  const share = async () => {
    if (state === 'copying') return;
    setState('copying');
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
    } catch {
      setState('manual');
    }
  };
  const hint = {
    idle: 'Share copies a link that includes your message.',
    copying: 'Copying link…',
    copied: 'Postcard link copied. Paste it into a message.',
    manual: 'Copy this link',
  };
  return (
    <>
      <div className="card-actions">
        {download}
        <button className="card-share" title="Copy postcard link" aria-disabled={state === 'copying'} onClick={share}>
          <Link2 aria-hidden="true" />Share
        </button>
      </div>
      <div className="card-handoff">
        <p role="status">{hint[state]}</p>
        {state === 'manual' && (
          <input aria-label="Postcard link" value={link} readOnly autoFocus onFocus={(e) => e.target.select()} />
        )}
      </div>
    </>
  );
}

export function Postcard({
  subject, scene, back, close, received,
}: {
  subject: TourDestination;
  scene: DiscoveryScene;
  back: () => void;
  close: () => void;
  received?: SharedPostcard;
}) {
  const [format, select] = useState<Format>(received?.format ?? 'Portrait');
  const [message, write] = useState(received?.message ?? subject.fact);
  const [times] = useState(() => postcardTimes(scene.seconds));
  const [selected, choose] = useState(0);
  const seconds = received?.seconds ?? times[selected];
  const [width, height] = formats[format];
  const [plate, setPlate] = useState<Plate>();
  const [file, setFile] = useState<string>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const preview = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    const logo = new Image();
    logo.src = './orbitona.svg';
    const start = performance.now();
    const capture = () => {
      if (cancelled) return;
      try {
        const frame = scene.capture(width, height, seconds, received?.sky);
        if (frame) setPlate({ frame, logo, seconds });
        else if (performance.now() - start < 10000) raf = requestAnimationFrame(capture);
        else fail(true);
      } catch {
        fail(true);
      }
    };
    fail(false);
    // A link can open before the regular HUD has requested these fonts.
    Promise.all([
      logo.decode(),
      document.fonts.load('550 90px "Space Grotesk Variable"', subject.title),
      document.fonts.load('500 30px "Plus Jakarta Sans Variable"', subject.fact + (received?.message ?? '')),
      document.fonts.load('500 17px "JetBrains Mono Variable"', 'orbitona.com'),
      document.fonts.ready,
    ]).then(capture, () => {
      if (!cancelled) fail(true);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [scene, width, height, seconds, attempt, received, subject]);

  // Never leave the previous PNG available while a newer preview is being
  // encoded. Debounce rapid typing and release every superseded blob URL.
  useLayoutEffect(() => {
    setFile(undefined);
    if (!plate || plate.frame.width !== width || plate.seconds !== seconds) return;
    const canvas = preview.current!;
    try {
      drawPostcard(canvas, plate.frame, plate.logo, subject, message);
    } catch {
      fail(true);
      return;
    }
    let cancelled = false;
    let url: string | undefined;
    const timer = window.setTimeout(async () => {
      try {
        const blob = await postcardBlob(canvas, subject, message);
        if (!cancelled) {
          url = URL.createObjectURL(blob);
          setFile(url);
        }
      } catch {
        if (!cancelled) fail(true);
      }
    }, 140);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [subject, plate, width, seconds, message]);

  const previewFrame = (
    <div className="card-preview">
      <canvas
        ref={preview}
        width={width}
        height={height}
        role="img"
        aria-label={subject.title + ' · ' + destinationLabel(subject) + ' · ' + message}
      />
    </div>
  );
  const download = (
    <a className="card-save" aria-disabled={!file} href={file} download={postcardName(subject.title, format)}>
      <Download aria-hidden="true" />Download PNG
    </a>
  );
  const error = (
    <div role="alert" className="card-error">
      Couldn’t prepare the image.
      <button onClick={() => retry((n) => n + 1)}>Try again</button>
    </div>
  );

  if (received) return (
    <section className="received-card">
      <div className="received-heading">
        <h2>Postcard from {subject.title}</h2>
        <button className="icon" aria-label="Close postcard" onClick={close} autoFocus><X /></button>
      </div>
      {previewFrame}
      {failed ? error : (
        <div className="card-actions">
          {download}
          <button className="card-share" onClick={back}>View flyby <ArrowRight /></button>
        </div>
      )}
    </section>
  );

  return (
    <section className="postcard">
      <button className="card-back" onClick={back} autoFocus><ArrowLeft />Back to flyby</button>
      {previewFrame}
      <FramePicker
        scene={scene}
        times={times}
        selected={selected}
        choose={choose}
        format={format}
        ready={plate?.frame.width === width}
      />
      <div className="card-tools">
        <h2>Make a postcard</h2>
        <div className="card-format">
          <span>Format</span>
          <output>{width} × {height} px</output>
        </div>
        <div className="segments" role="group" aria-label="Postcard format">
          {(Object.keys(formats) as Format[]).map((key) => (
            <button key={key} aria-pressed={key === format} onClick={() => select(key)}>{key}</button>
          ))}
        </div>
        <div className="card-caption">
          <label htmlFor="card-message">Message</label>
          <button onClick={() => write(subject.fact)} disabled={message === subject.fact}>
            <RotateCcw />Restore fact
          </button>
        </div>
        <textarea
          id="card-message"
          value={message}
          onChange={(e) => write(e.target.value)}
          maxLength={messageLimit}
          rows={3}
          placeholder="Add a message or leave blank"
          aria-describedby="card-count"
        />
        <div className="card-meta">
          <button onClick={() => write('')} disabled={!message}>Clear</button>
          <span id="card-count">{message.length} / {messageLimit}</span>
        </div>
        {failed ? error : (
          <PostcardActions
            key={format + selected + message}
            download={download}
            card={{ id: subject.id, format, message, seconds, sky: scene.skyMode }}
          />
        )}
      </div>
    </section>
  );
}
