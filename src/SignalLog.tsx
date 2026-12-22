import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Radio, RotateCcw, X } from 'lucide-react';
import { nextClue, readSignalLog, relays, rescue, type Subject } from './engine/galaxySignals';
import { readPreference, writePreference } from './engine/preferences';
import { worlds } from './engine/starChart';
import { RelayArt } from './RelayArt';

// Keep progress above the modal so a standalone copy with blocked storage
// can still close and reopen the galaxy during the same session.
export function useSignalLog() {
  const [entries, setEntries] = useState(() => readSignalLog(readPreference('signalLog.v1')));
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'orbitona.signalLog.v1' || event.key === null) setEntries(readSignalLog(event.newValue));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function save(next: Subject[]) {
    setEntries(next);
    writePreference('signalLog.v1', JSON.stringify(next));
  }
  return {
    entries,
    count: Math.min(entries.length, worlds.length),
    clue: nextClue(entries),
    record: (name: Subject) => {
      if (!entries.includes(name)) save([...entries, name]);
    },
    reset: () => save([]),
  };
}

export type Log = ReturnType<typeof useSignalLog>;

export function Transmission({ name, finalClue }: { name: Subject; finalClue?: string }) {
  const relay = name === 'Death Star' ? rescue : relays[name];
  return (
    <div className="sw-transmission">
      <RelayArt name={name} />
      <strong><Check />{relay.site}</strong>
      {finalClue ? <p className="sw-last">{finalClue}</p> : <p>“{relay.message}”</p>}
    </div>
  );
}

export function SignalLog({ log, close, chart }: {
  log: Log;
  close: () => void;
  chart: (name: Subject) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState(false);
  const confirming = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    if (confirm || confirming.current) {
      dialog.current?.querySelector<HTMLButtonElement>(confirm ? '.sw-log-reset .sw-back' : '.sw-reset')?.focus();
    }
    confirming.current = confirm;
  }, [confirm]);
  const { entries, count, clue } = log;
  const { next: destination, from: lead } = clue;
  return (
    <dialog
      className="sw-log"
      aria-label="Signal log"
      ref={dialog}
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault();
        if (confirm) setConfirm(false);
        else close();
      }}
    >
      <div className="sw-log-head">
        <h2>Signal log</h2>
        <span>{count} / {worlds.length}</span>
        <button className="icon" aria-label="Close signal log" onClick={close}><X /></button>
      </div>
      {confirm ? (
        <div className="sw-log-reset">
          <h3>Erase the signal log?</h3>
          <p>This clears your transmissions on this device and starts the search over.</p>
          <button className="sw-back" onClick={() => setConfirm(false)}>Keep log</button>
          <button className="sw-travel" onClick={() => {
            log.reset();
            chart('Tatooine');
          }}>Erase and restart</button>
        </div>
      ) : (
        <div className="sw-log-body">
          {lead ? (
            <div className="sw-log-current">
              <h3>{lead}</h3>
              <Transmission name={lead} />
            </div>
          ) : (
            <div className="sw-lead">
              <strong><Radio />{clue.site}</strong>
              <p>{clue.message}</p>
            </div>
          )}
          {entries.length === 0 && (
            <p>Jump to a world, then turn the globe until the beacon lines up with the scanner. Decode its signal to get your next clue.</p>
          )}
          {destination && (
            <button className="sw-back" onClick={() => chart(destination)}>Reveal destination on map</button>
          )}
          {entries.filter((name) => name !== lead).reverse().map((name) => (
            <button className="sw-log-entry" key={name} title={'Show ' + name + ' on map'} onClick={() => chart(name)}>
              <span>{name} <ChevronRight /></span>
              <Transmission name={name} />
            </button>
          ))}
          {entries.length > 0 && (
            <button className="sw-reset" onClick={() => setConfirm(true)}><RotateCcw />Start over</button>
          )}
        </div>
      )}
    </dialog>
  );
}
