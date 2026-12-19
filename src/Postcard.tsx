import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Download, RotateCcw, Share2 } from 'lucide-react';
import { destinationLabel, type TourDestination } from './engine/tourCatalog';
import type { DiscoveryScene } from './engine/tourScene';
import {
  drawPostcard, formats, messageLimit, postcardBlob, postcardName, type Format,
} from './engine/postcard';
import { sharePostcard } from './engine/postcardShare';
import './postcard.css';

type Plate = { frame: ImageData; logo: HTMLImageElement };
type PostcardFile = { png: File; url: string };
type ShareState = 'idle' | 'sharing' | 'unsupported' | 'failed' | 'copying' | 'copied' | 'denied';

function PostcardActions({ file }: { file?: PostcardFile }) {
  const [state, setState] = useState<ShareState>('idle');
  const busy = state === 'sharing' || state === 'copying';
  const canCopy = typeof ClipboardItem === 'function' && typeof navigator.clipboard?.write === 'function';
  const fallback = state !== 'idle' && state !== 'sharing';
  const share = async () => {
    if (!file || busy) return;
    setState('sharing');
    const result = await sharePostcard(file.png);
    setState(result === 'opened' || result === 'cancelled' ? 'idle' : result);
  };
  const copy = async () => {
    if (!file || busy) return;
    setState('copying');
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file.png })]);
      setState('copied');
    } catch {
      setState('denied');
    }
  };
  const hint = {
    idle: file ? 'Created on this device.' : 'Preparing image…',
    sharing: 'Opening share menu…',
    unsupported: canCopy ? 'Copy the image to paste in a message.' : 'Download the PNG and attach it to a message.',
    failed: canCopy ? 'Sharing failed. Copy or attach the PNG.' : 'Sharing failed. Download and attach the PNG.',
    copying: 'Copying image…',
    copied: 'Image copied. Paste it into a message.',
    denied: 'Couldn’t copy. Download and attach the PNG.',
  };
  return (
    <>
      <div className="card-actions">
        <a className="card-save" aria-disabled={!file} href={file?.url} download={file?.png.name}>
          <Download aria-hidden="true" />Download PNG
        </a>
        <button className="card-share" disabled={!file} aria-disabled={busy} onClick={share}>
          <Share2 aria-hidden="true" />Share
        </button>
      </div>
      <div className="card-handoff">
        <p role="status">{hint[state]}</p>
        {fallback && canCopy && (
          <button onClick={copy} aria-disabled={busy}><Copy aria-hidden="true" />Copy image</button>
        )}
      </div>
    </>
  );
}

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
  const [file, setFile] = useState<PostcardFile>();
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
          const png = new File([blob], postcardName(subject.title, format), { type: blob.type });
          url = URL.createObjectURL(png);
          setFile({ url, png });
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
  }, [subject, plate, width, format, message]);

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
          <PostcardActions key={file?.url} file={file} />
        )}
      </div>
    </section>
  );
}
