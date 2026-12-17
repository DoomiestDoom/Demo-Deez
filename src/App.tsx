import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Box,
  Camera,
  Castle,
  CircleDot,
  CloudRain,
  Disc,
  Flame,
  Hand,
  Layers,
  Music,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { ToyboxEngine } from './engine/physicsWorld';
import type {
  CameraPreset,
  EngineSettings,
  EngineStats,
  ScenePresetId,
  SoundPatch,
  ToolId,
  ToyKind,
} from './types';

const TOOLS: Array<{
  id: ToolId;
  label: string;
  keyNum: string;
  bg: string;
  fg: string;
  hint: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  {
    id: 'launch',
    label: 'Cannon',
    keyNum: '1',
    bg: '#FF5E5B',
    fg: '#FFFDF7',
    hint: 'Click to fire • Hold to charge MEGA shot • Right-drag to orbit',
    Icon: Target,
  },
  {
    id: 'grab',
    label: 'Grab',
    keyNum: '2',
    bg: '#FFCA3A',
    fg: '#242933',
    hint: 'Click & drag any toy to lift & fling • Right-drag to orbit',
    Icon: Hand,
  },
  {
    id: 'spawn',
    label: 'Drop',
    keyNum: '3',
    bg: '#00C49A',
    fg: '#242933',
    hint: 'Click or hold-drag to shower toys • Right-drag to orbit',
    Icon: Box,
  },
  {
    id: 'vortex',
    label: 'Vortex',
    keyNum: '4',
    bg: '#9B5DE5',
    fg: '#FFFDF7',
    hint: 'Hold to swirl a 3D tornado • Release to pop! • Shift+Click for mega blast',
    Icon: Wind,
  },
  {
    id: 'bumper',
    label: 'Bumper',
    keyNum: '5',
    bg: '#FF8C42',
    fg: '#242933',
    hint: 'Click table to place Musical Bumper • Shift+Click for Spring Jump Pad',
    Icon: Disc,
  },
  {
    id: 'pop',
    label: 'Pop!',
    keyNum: '6',
    bg: '#FF66B3',
    fg: '#FFFDF7',
    hint: 'Click any toy to POP it into 4 mini bouncy balls!',
    Icon: Sparkles,
  },
];

const PRESETS: Array<{
  id: ScenePresetId;
  label: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { id: 'castle', label: 'Castle', Icon: Castle },
  { id: 'dominoes', label: 'Dominoes', Icon: Layers },
  { id: 'plinko', label: 'Plinko', Icon: Music },
  { id: 'bowling', label: 'Bowling', Icon: CircleDot },
  { id: 'zerog', label: 'Zero-G', Icon: Orbit },
];

const SOUND_PATCHES: Array<{ id: SoundPatch; label: string }> = [
  { id: 'marimba', label: 'Marimba' },
  { id: 'toypiano', label: 'Toy Piano' },
  { id: 'chiptune', label: '8-Bit' },
  { id: 'bubble', label: 'Bubble' },
];

const CAMERA_ORDER: Array<{ id: CameraPreset; label: string }> = [
  { id: 'iso', label: 'Iso' },
  { id: 'low', label: 'Action' },
  { id: 'top', label: 'Top' },
];

const TOY_KINDS: Array<{ id: ToyKind; label: string }> = [
  { id: 'mix', label: 'Mix' },
  { id: 'ball', label: 'Ball' },
  { id: 'block', label: 'Block' },
  { id: 'capsule', label: 'Pill' },
  { id: 'gem', label: 'Gem' },
  { id: 'mega', label: 'Mega' },
];

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ToyboxEngine | null>(null);

  const [activePreset, setActivePreset] = useState<ScenePresetId>('castle');
  const [camIdx, setCamIdx] = useState(0);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [noteFlash, setNoteFlash] = useState(false);

  const [settings, setSettings] = useState<EngineSettings>({
    tool: 'launch',
    toyKind: 'mix',
    gravity: -14,
    bounciness: 0.72,
    timeScale: 1,
    paused: false,
    wallsEnabled: true,
    fountainEnabled: false,
    soundEnabled: true,
    soundPatch: 'marimba',
  });

  const [stats, setStats] = useState<EngineStats>({
    bodies: 0,
    bumpers: 0,
    fps: 60,
    lastNote: null,
    noteSeq: 0,
    combo: 0,
    isCharging: false,
    chargeLevel: 0,
  });

  const lastSeqRef = useRef(0);

  const applySettings = useCallback((patch: Partial<EngineSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      engineRef.current?.updateSettings(patch);
      return next;
    });
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const engine = new ToyboxEngine(
      el,
      (nextStats) => {
        setStats(nextStats);
        if (nextStats.noteSeq !== lastSeqRef.current) {
          lastSeqRef.current = nextStats.noteSeq;
          setNoteFlash(true);
          window.setTimeout(() => setNoteFlash(false), 140);
        }
      },
      (presetPatch) => {
        setSettings((prev) => ({ ...prev, ...presetPatch }));
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectPreset = useCallback((preset: ScenePresetId) => {
    setActivePreset(preset);
    engineRef.current?.loadPreset(preset, true);
  }, []);

  const handleCycleSoundPatch = useCallback(() => {
    const idx = SOUND_PATCHES.findIndex((p) => p.id === settings.soundPatch);
    const next = SOUND_PATCHES[(idx + 1) % SOUND_PATCHES.length];
    applySettings({ soundPatch: next.id, soundEnabled: true });
    engineRef.current?.sound.playUiClick(1.15);
  }, [settings.soundPatch, applySettings]);

  const handleCycleCamera = useCallback(() => {
    const nextIdx = (camIdx + 1) % CAMERA_ORDER.length;
    setCamIdx(nextIdx);
    engineRef.current?.setCameraPreset(CAMERA_ORDER[nextIdx].id);
    engineRef.current?.sound.playUiClick(1.05);
  }, [camIdx]);

  // Keyboard shortcuts for snappy demoing!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (key >= '1' && key <= '6') {
        const idx = Number(key) - 1;
        applySettings({ tool: TOOLS[idx].id });
        engineRef.current?.sound.playUiClick(0.95 + idx * 0.08);
      } else if (e.code === 'Space') {
        e.preventDefault();
        applySettings({ paused: !settings.paused });
        engineRef.current?.sound.playUiClick(0.9);
      } else if (key === 'r') {
        engineRef.current?.loadPreset(activePreset, true);
      } else if (key === 'q') {
        engineRef.current?.triggerQuake();
      } else if (key === 'e') {
        engineRef.current?.triggerToyRain(16);
      } else if (key === 's') {
        const nextScale = settings.timeScale < 0.5 ? 1 : 0.25;
        applySettings({ timeScale: nextScale });
        engineRef.current?.sound.playUiClick(nextScale < 1 ? 0.7 : 1.25);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePreset, applySettings, settings.paused, settings.timeScale]);

  const currentTool = TOOLS.find((t) => t.id === settings.tool) ?? TOOLS[0];
  const currentPatchLabel =
    SOUND_PATCHES.find((p) => p.id === settings.soundPatch)?.label ?? 'Marimba';

  return (
    <div className="app-root">
      {/* 3D Interactive Canvas */}
      <div ref={hostRef} className="canvas-host" data-tool={settings.tool} />

      {/* Floating Tactile HUD */}
      <div className="hud-layer">
        {/* TOP BAR */}
        <div className="hud-top">
          {/* Brand + Live Music & Combo Readout */}
          <div className="hud-group">
            <div className="toy-panel brand-pill">
              <div className="brand-icon">
                <Sparkles size={18} strokeWidth={2.6} />
              </div>
              <div>
                <div className="brand-title">BOOPBOX 3D</div>
                <div className="brand-sub">Physics Toybox</div>
              </div>
            </div>

            <div className={`stat-chip note-pill ${noteFlash ? 'pop' : ''}`} title="Last musical collision note">
              <AudioLines size={14} strokeWidth={2.5} />
              <span>{stats.lastNote ?? '---'}</span>
            </div>

            <div className="stat-chip" title="Active toys & framerate">
              <span>{stats.bodies} toys</span>
              <span style={{ opacity: 0.4 }}>•</span>
              <span>{stats.fps} fps</span>
            </div>

            {stats.combo >= 3 && (
              <div className="combo-pill" key={stats.combo}>
                {stats.combo}x BOOP!
              </div>
            )}
          </div>

          {/* Center Scene Presets */}
          <div className="hud-group">
            <div className="toy-panel preset-strip">
              {PRESETS.map(({ id, label, Icon }) => {
                const active = activePreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`toy-btn ${active ? 'accent-sun is-active' : ''}`}
                    onClick={() => handleSelectPreset(id)}
                  >
                    <Icon size={14} strokeWidth={2.5} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Audio / Camera / Tune Controls */}
          <div className="hud-group">
            <button
              type="button"
              className={`toy-btn ${settings.soundEnabled ? 'accent-mint' : ''}`}
              onClick={() => applySettings({ soundEnabled: !settings.soundEnabled })}
              title="Toggle musical physics synth"
            >
              {settings.soundEnabled ? <Volume2 size={15} strokeWidth={2.5} /> : <VolumeX size={15} strokeWidth={2.5} />}
            </button>

            <button
              type="button"
              className="toy-btn"
              onClick={handleCycleSoundPatch}
              title="Switch musical instrument"
            >
              <Music size={14} strokeWidth={2.5} />
              <span>{currentPatchLabel}</span>
            </button>

            <button
              type="button"
              className="toy-btn"
              onClick={handleCycleCamera}
              title="Cycle camera view"
            >
              <Camera size={14} strokeWidth={2.5} />
              <span>{CAMERA_ORDER[camIdx].label}</span>
            </button>

            <button
              type="button"
              className={`toy-btn ${inspectorOpen ? 'accent-sky' : ''}`}
              onClick={() => {
                setInspectorOpen((v) => !v);
                engineRef.current?.sound.playUiClick(1.1);
              }}
              title="Toggle physics knobs"
            >
              <SlidersHorizontal size={14} strokeWidth={2.5} />
              <span>Tune</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLLAPSIBLE PHYSICS TUNING PANEL */}
        <div className={`inspector-wrap ${inspectorOpen ? '' : 'collapsed'}`}>
          <div className="toy-panel inspector-card">
            {/* Toy Shape Picker */}
            <div>
              <div className="section-label">
                <span>Toy Shape</span>
                <span className="mono-val">{settings.toyKind.toUpperCase()}</span>
              </div>
              <div className="mini-grid">
                {TOY_KINDS.map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    className={`toy-btn ${settings.toyKind === tk.id ? 'accent-coral is-active' : ''}`}
                    onClick={() => {
                      applySettings({ toyKind: tk.id });
                      engineRef.current?.sound.playUiClick(1.08);
                    }}
                  >
                    {tk.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Gravity Controls */}
            <div>
              <div className="section-label">
                <span>Gravity</span>
                <span className="mono-val">{settings.gravity.toFixed(1)}</span>
              </div>
              <div className="grav-row">
                {[
                  { label: 'Earth', val: -14 },
                  { label: 'Moon', val: -3.2 },
                  { label: 'Zero', val: 0 },
                  { label: 'Float', val: 4.5 },
                ].map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    className={`toy-btn ${Math.abs(settings.gravity - g.val) < 0.4 ? 'accent-berry is-active' : ''}`}
                    onClick={() => {
                      applySettings({ gravity: g.val });
                      engineRef.current?.sound.playUiClick(1.0);
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <input
                type="range"
                className="toy-slider"
                min={-28}
                max={10}
                step={0.5}
                value={settings.gravity}
                onChange={(e) => applySettings({ gravity: Number(e.target.value) })}
              />
            </div>

            {/* Bounciness */}
            <div>
              <div className="section-label">
                <span>Boing! (Bounce)</span>
                <span className="mono-val">{Math.round(settings.bounciness * 100)}%</span>
              </div>
              <input
                type="range"
                className="toy-slider mint"
                min={0.05}
                max={0.96}
                step={0.01}
                value={settings.bounciness}
                onChange={(e) => applySettings({ bounciness: Number(e.target.value) })}
              />
            </div>

            {/* Time Scale */}
            <div>
              <div className="section-label">
                <span>Time Speed</span>
                <span className="mono-val">
                  {settings.paused ? 'FROZEN' : `${settings.timeScale}x`}
                </span>
              </div>
              <div className="mini-grid">
                <button
                  type="button"
                  className={`toy-btn ${!settings.paused && settings.timeScale === 1 ? 'accent-sun is-active' : ''}`}
                  onClick={() => {
                    applySettings({ paused: false, timeScale: 1 });
                    engineRef.current?.sound.playUiClick(1.1);
                  }}
                >
                  1x
                </button>
                <button
                  type="button"
                  className={`toy-btn ${!settings.paused && settings.timeScale < 0.5 ? 'accent-sky is-active' : ''}`}
                  onClick={() => {
                    applySettings({ paused: false, timeScale: 0.25 });
                    engineRef.current?.sound.playUiClick(0.75);
                  }}
                >
                  Slow-Mo
                </button>
                <button
                  type="button"
                  className={`toy-btn ${settings.paused ? 'accent-ink is-active' : ''}`}
                  onClick={() => {
                    applySettings({ paused: !settings.paused });
                    engineRef.current?.sound.playUiClick(0.85);
                  }}
                >
                  {settings.paused ? <Play size={12} /> : <Pause size={12} />}
                  <span>{settings.paused ? 'Play' : 'Freeze'}</span>
                </button>
              </div>
            </div>

            {/* Arena Rim & Clear */}
            <div className="toggle-row">
              <button
                type="button"
                className={`toy-btn ${settings.wallsEnabled ? 'accent-mint' : ''}`}
                onClick={() => {
                  applySettings({ wallsEnabled: !settings.wallsEnabled });
                  engineRef.current?.sound.playUiClick(1.0);
                }}
              >
                <Shield size={13} strokeWidth={2.5} />
                <span>{settings.wallsEnabled ? 'Rim ON' : 'Rim OFF'}</span>
              </button>

              <button
                type="button"
                className="toy-btn"
                onClick={() => {
                  engineRef.current?.clearAll(true);
                  engineRef.current?.sound.playPop();
                }}
              >
                <Trash2 size={13} strokeWidth={2.5} />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM TOOL DOCK & CHAOS TRIGGERS */}
        <div className="hud-bottom">
          <div className="hint-row">
            {stats.isCharging && stats.chargeLevel > 0.08 ? (
              <div className="charge-bar-wrap">
                <div
                  className="charge-bar-fill"
                  style={{ width: `${Math.round(stats.chargeLevel * 100)}%` }}
                />
              </div>
            ) : (
              <div className="hint-pill">{currentTool.hint}</div>
            )}
          </div>

          <div className="dock-panel">
            {TOOLS.map(({ id, label, keyNum, bg, fg, Icon }) => {
              const selected = settings.tool === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`tool-keycap ${selected ? 'selected' : ''}`}
                  style={selected ? { backgroundColor: bg, color: fg } : undefined}
                  onClick={() => {
                    applySettings({ tool: id });
                    engineRef.current?.sound.playUiClick(0.95 + Number(keyNum) * 0.06);
                  }}
                >
                  <span className="key-badge">{keyNum}</span>
                  <Icon size={19} strokeWidth={2.5} />
                  <span className="tool-keycap-label">{label}</span>
                </button>
              );
            })}

            <div className="dock-divider" />

            <div className="chaos-stack">
              <button
                type="button"
                className="toy-btn accent-sky chaos-btn"
                onClick={() => engineRef.current?.triggerToyRain(16)}
                title="Drop a shower of toys (E)"
              >
                <CloudRain size={16} strokeWidth={2.5} />
                <span>Toy Rain</span>
              </button>

              <button
                type="button"
                className="toy-btn accent-orange chaos-btn"
                onClick={() => engineRef.current?.triggerQuake()}
                title="Shake the entire playtable (Q)"
              >
                <Zap size={16} strokeWidth={2.5} />
                <span>Quake!</span>
              </button>

              <button
                type="button"
                className={`toy-btn chaos-btn ${settings.fountainEnabled ? 'accent-pink is-active' : ''}`}
                onClick={() => {
                  applySettings({ fountainEnabled: !settings.fountainEnabled });
                  engineRef.current?.sound.playUiClick(1.2);
                }}
                title="Toggle continuous toy fountain"
              >
                <Flame size={16} strokeWidth={2.5} />
                <span>Fountain</span>
              </button>

              <button
                type="button"
                className="toy-btn chaos-btn"
                onClick={() => engineRef.current?.loadPreset(activePreset, true)}
                title="Reset current scene (R)"
              >
                <RotateCcw size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
