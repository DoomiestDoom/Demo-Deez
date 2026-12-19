import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, RotateCcw } from 'lucide-react';
import { destinationLabel, type TourDestination } from './engine/tourCatalog';
import type { DiscoveryScene } from './engine/tourScene';
import {
  drawPostcard, formats, messageLimit, postcardBlob, postcardName, type Format,
} from './engine/postcard';
import './postcard.css';

type Plate = { frame: ImageData; logo: HTMLImageElement };

export function Postcard({
  subject, scene, back,
}: {
  subject: TourDestination;
  scene: DiscoveryScene;
  back: () => void;
}) {
  const [format, select] = useState<Format>('Portrait');
  const [message, write] = useState(subject.fact);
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
        const frame = scene.capture(width, height);
        if (frame) setPlate({ frame, logo });
        else if (performance.now() - start < 10000) raf = requestAnimationFrame(capture);
        else fail(true);
      } catch {
        fail(true);
      }
    };
    fail(false);
    Promise.all([document.fonts.ready, logo.decode()]).then(capture, () => {
      if (!cancelled) fail(true);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [scene, width, height, attempt]);

  // Never leave the previous PNG available while a newer preview is being
  // encoded. Debounce rapid typing and release every superseded blob URL.
  useLayoutEffect(() => {
    setFile(undefined);
    if (!plate || plate.frame.width !== width) return;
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
  }, [subject, plate, width, message]);

  return (
    <section className="postcard">
      <button className="card-back" onClick={back} autoFocus><ArrowLeft />Back to flyby</button>
      <div className="card-preview">
        <canvas
          ref={preview}
          width={width}
          height={height}
          role="img"
          aria-label={subject.title + ' · ' + destinationLabel(subject) + ' · ' + message}
        />
      </div>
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
        {failed ? (
          <div role="alert" className="card-error">
            Couldn’t prepare the image.
            <button onClick={() => retry((n) => n + 1)}>Try again</button>
          </div>
        ) : (
          <a
            className="card-save"
            aria-disabled={!file}
            aria-live="polite"
            href={file}
            download={postcardName(subject.title, format)}
          >
            <Download aria-hidden="true" />{file ? 'Download PNG' : 'Preparing image…'}
          </a>
        )}
        <p>Created on this device. Nothing is uploaded.</p>
      </div>
    </section>
  );
}
