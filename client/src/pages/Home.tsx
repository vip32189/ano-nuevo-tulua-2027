import { useCallback, useEffect, useRef, useState } from "react";
import { Check, FlaskConical, Play, RefreshCw, RotateCcw, Square, Volume2, VolumeX } from "lucide-react";

const TARGET = Date.parse("2027-01-01T05:00:00.000Z");
const CELEBRATION_WINDOW = 60_000;
const FINAL_COUNTDOWN_WINDOW = 10_000;
export const COUNTDOWN_FIREWORK_INTENSITY = 0.25;
export const SIMULATION_DURATION_MS = 120_000;

export function getSimulationTime(elapsedMs: number): number {
  const elapsed = Math.max(0, Math.min(SIMULATION_DURATION_MS, elapsedMs));
  return TARGET - CELEBRATION_WINDOW + elapsed;
}

type SyncState = "syncing" | "internet" | "device";
type TimeParts = { days: number; hours: number; minutes: number; seconds: number; millis: number };
type WindowWithWebkitAudio = Window & { webkitAudioContext?: typeof AudioContext };

export function splitTime(remainingMs: number): TimeParts {
  const total = Math.max(0, Math.floor(remainingMs));
  const days = Math.floor(total / 86_400_000);
  const hours = Math.floor((total % 86_400_000) / 3_600_000);
  const minutes = Math.floor((total % 3_600_000) / 60_000);
  const seconds = Math.floor((total % 60_000) / 1000);
  return { days, hours, minutes, seconds, millis: total % 1000 };
}

export function isCelebrationTime(now: number): boolean {
  return getCelebrationIntensity(now) > 0;
}

export function getCelebrationIntensity(now: number): number {
  if (now < TARGET - FINAL_COUNTDOWN_WINDOW || now >= TARGET + CELEBRATION_WINDOW) return 0;
  if (now < TARGET) return COUNTDOWN_FIREWORK_INTENSITY;
  return 1 - (now - TARGET) / CELEBRATION_WINDOW;
}

export function getFireworkParticleCount(intensity: number): number {
  const level = Math.max(0, Math.min(1, intensity));
  return Math.round(16 + 84 * level);
}

export function getFireworkLaunchDelay(now: number): number {
  if (now < TARGET) return 1_000;
  return 1_000 + (1 - getCelebrationIntensity(now)) * 2_000;
}

export function getFireworkBurstCount(now: number): number {
  if (now < TARGET) return 1;
  return Math.max(1, Math.round(24 * getCelebrationIntensity(now)));
}

export function hasReachedFinalState(now: number): boolean {
  return now >= TARGET + CELEBRATION_WINDOW;
}

async function fetchInternetTime(): Promise<number> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4500);
  const endpoints = [
    "https://worldtimeapi.org/api/timezone/America/Bogota",
    "https://timeapi.io/api/Time/current/zone?timeZone=America%2FBogota",
  ];
  try {
    for (const endpoint of endpoints) {
      try {
        const start = Date.now();
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        const received = Date.now();
        if (!response.ok) continue;
        const data = await response.json();
        const timestamp = typeof data.unixtime === "number"
          ? data.unixtime * 1000
          : data.dateTime ? Date.parse(data.dateTime)
            : data.currentLocalTime ? Date.parse(data.currentLocalTime) : NaN;
        if (Number.isFinite(timestamp)) return timestamp + Math.max(0, received - start) / 2;
      } catch {
        // Fallback to the device clock when public time sources are unavailable.
      }
    }
    throw new Error("No se pudo consultar una fuente horaria");
  } finally {
    window.clearTimeout(timeout);
  }
}

function playFireworkBurst(context: AudioContext, intensity: number, output: AudioNode) {
  const level = Math.max(0, Math.min(1, intensity));
  if (level === 0) return;
  const now = context.currentTime;
  const sampleLength = Math.ceil(context.sampleRate * 0.9);
  const noiseBuffer = context.createBuffer(1, sampleLength, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let index = 0; index < sampleLength; index++) {
    samples[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / sampleLength, 1.5);
  }

  const body = context.createBufferSource();
  body.buffer = noiseBuffer;
  const bodyFilter = context.createBiquadFilter();
  bodyFilter.type = "lowpass";
  bodyFilter.frequency.setValueAtTime(2400, now);
  bodyFilter.frequency.exponentialRampToValueAtTime(150, now + 0.82);
  const bodyGain = context.createGain();
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.11 * level, now + 0.005);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.86);
  body.connect(bodyFilter); bodyFilter.connect(bodyGain); bodyGain.connect(output);
  body.start(now, 0, 0.9);

  const crack = context.createBufferSource();
  crack.buffer = noiseBuffer;
  const crackFilter = context.createBiquadFilter();
  crackFilter.type = "highpass";
  crackFilter.frequency.value = 1900;
  const crackGain = context.createGain();
  crackGain.gain.setValueAtTime(0.0001, now);
  crackGain.gain.exponentialRampToValueAtTime(0.055 * level, now + 0.002);
  crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  crack.connect(crackFilter); crackFilter.connect(crackGain); crackGain.connect(output);
  crack.start(now, 0, 0.09);

  const boom = context.createOscillator();
  boom.type = "sine";
  boom.frequency.setValueAtTime(112, now);
  boom.frequency.exponentialRampToValueAtTime(38, now + 0.38);
  const boomGain = context.createGain();
  boomGain.gain.setValueAtTime(0.0001, now);
  boomGain.gain.exponentialRampToValueAtTime(0.075 * level, now + 0.008);
  boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  boom.connect(boomGain); boomGain.connect(output);
  boom.start(now); boom.stop(now + 0.43);

  const subBoom = context.createOscillator();
  subBoom.type = "triangle";
  subBoom.frequency.setValueAtTime(58 + Math.random() * 18, now);
  subBoom.frequency.exponentialRampToValueAtTime(26, now + 0.62);
  const subGain = context.createGain();
  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.exponentialRampToValueAtTime(0.045 * level, now + 0.018);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
  subBoom.connect(subGain); subGain.connect(output);
  subBoom.start(now); subBoom.stop(now + 0.7);

  const sparkleCount = Math.max(5, Math.round(16 * level));
  for (let index = 0; index < sparkleCount; index++) {
    const sparkle = context.createBufferSource();
    sparkle.buffer = noiseBuffer;
    const sparkleFilter = context.createBiquadFilter();
    sparkleFilter.type = "highpass";
    sparkleFilter.frequency.value = 2500 + Math.random() * 1200;
    const sparkleGain = context.createGain();
    const start = now + 0.08 + index * 0.03 + Math.random() * 0.18;
    sparkleGain.gain.setValueAtTime(0.0001, start);
    sparkleGain.gain.exponentialRampToValueAtTime((0.016 + Math.random() * 0.01) * level, start + 0.003);
    sparkleGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06 + Math.random() * 0.05);
    sparkle.connect(sparkleFilter); sparkleFilter.connect(sparkleGain); sparkleGain.connect(output);
    sparkle.start(start, Math.random() * 0.2, 0.06);
  }
}

function Fireworks({ enabled, intensity, time, soundEnabled, playSound }: { enabled: boolean; intensity: number; time: number; soundEnabled: boolean; playSound: (intensity: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabledRef = useRef(enabled);
  const intensityRef = useRef(intensity);
  const timeRef = useRef(time);
  const soundEnabledRef = useRef(soundEnabled);
  const playSoundRef = useRef(playSound);
  useEffect(() => { enabledRef.current = enabled; }, [enabled]);
  useEffect(() => { intensityRef.current = intensity; }, [intensity]);
  useEffect(() => { timeRef.current = time; }, [time]);
  useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);
  useEffect(() => { playSoundRef.current = playSound; }, [playSound]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0, height = 0, frame = 0, lastLaunch = Number.NEGATIVE_INFINITY;
    let previousTime = time;
    const particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }> = [];
    const colors = ["#f7d77a", "#ffe8b0", "#ef9c6a", "#b2d8ff", "#f6a7c5"];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const burst = (intensity: number, burstCount: number) => {
      for (let burstIndex = 0; burstIndex < burstCount; burstIndex++) {
        const x = width * (0.08 + Math.random() * 0.84);
        const y = height * (0.08 + Math.random() * 0.58);
        const count = getFireworkParticleCount(intensity);
        const color = colors[Math.floor(Math.random() * colors.length)];
        for (let i = 0; i < count; i++) {
          const angle = Math.PI * 2 * i / count + Math.random() * 0.1;
          const speed = 0.55 + Math.random() * (1.2 + 2.6 * intensity);
          const max = 24 + Math.random() * (35 + 35 * intensity);
          particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: max, max, color, size: 0.7 + Math.random() * (0.8 + 1.6 * intensity) });
        }
        if (soundEnabledRef.current) playSoundRef.current(intensity / Math.sqrt(burstCount));
      }
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, width, height);
      const intensity = intensityRef.current;
      const currentTime = timeRef.current;
      if (!enabledRef.current) lastLaunch = Number.NEGATIVE_INFINITY;
      else if (!document.hidden && intensity > 0) {
        const crossedMidnight = previousTime < TARGET && currentTime >= TARGET;
        const delay = getFireworkLaunchDelay(currentTime);
        if (crossedMidnight || now - lastLaunch >= delay) {
          burst(intensity, getFireworkBurstCount(currentTime));
          lastLaunch = now;
        }
      }
      previousTime = currentTime;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.026; p.vx *= 0.993; p.life -= 1;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, p.life / 17) * Math.min(1, p.life / p.max * 2.3) * (0.15 + intensity * 0.85);
        ctx.fillStyle = p.color; ctx.shadowBlur = 3 + intensity * 6; ctx.shadowColor = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    };
    resize(); window.addEventListener("resize", resize); frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />;
}

function Digit({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return <div className={`time-unit${wide ? " time-unit-wide" : ""}`}>
    <span className="time-value" aria-label={`${value} ${label}`}>{value}</span>
    <span className="time-label">{label}</span>
  </div>;
}

export default function Home() {
  const [realNow, setRealNow] = useState(() => Date.now());
  const [offset, setOffset] = useState(0);
  const [syncState, setSyncState] = useState<SyncState>("syncing");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundAvailable, setSoundAvailable] = useState(true);
  const [testing, setTesting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [simulatedNow, setSimulatedNow] = useState(TARGET - FINAL_COUNTDOWN_WINDOW);
  const [manualText, setManualText] = useState("2026-12-31T23:59:50");
  const [showTest, setShowTest] = useState(false);
  const playbackStartRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioOutputRef = useRef<GainNode | null>(null);
  const playSound = useCallback((intensity: number) => {
    const context = audioContextRef.current;
    const output = audioOutputRef.current;
    if (context?.state === "running" && output) playFireworkBurst(context, intensity, output);
  }, []);
  const toggleSound = useCallback(() => {
    if (soundEnabled) { setSoundEnabled(false); return; }
    const AudioContextClass = window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioContextClass) { setSoundAvailable(false); return; }
    const context = audioContextRef.current ?? new AudioContextClass();
    audioContextRef.current = context;
    if (!audioOutputRef.current) {
      const output = context.createGain();
      output.gain.value = 2.8;
      output.connect(context.destination);
      audioOutputRef.current = output;
    }
    setSoundEnabled(true);
    void context.resume().catch(() => { setSoundEnabled(false); setSoundAvailable(false); });
  }, [soundEnabled]);
  useEffect(() => () => {
    const context = audioContextRef.current;
    if (context && context.state !== "closed") void context.close();
  }, []);
  const sync = useCallback(async () => {
    setSyncState("syncing");
    try {
      const internetNow = await fetchInternetTime();
      setOffset(internetNow - Date.now()); setSyncState("internet");
    } catch {
      setOffset(0); setSyncState("device");
    }
  }, []);
  useEffect(() => { void sync(); const id = window.setInterval(() => void sync(), 5 * 60_000); return () => window.clearInterval(id); }, [sync]);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setRealNow(Date.now());
      const playbackStart = playbackStartRef.current;
      if (playbackStart !== null) {
        const elapsed = performance.now() - playbackStart;
        setSimulatedNow(getSimulationTime(elapsed));
        if (elapsed >= SIMULATION_DURATION_MS) {
          playbackStartRef.current = null;
          setPlaying(false);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, []);

  const now = testing ? simulatedNow : realNow + offset;
  const celebration = isCelebrationTime(now);
  const fireworkIntensity = getCelebrationIntensity(now);
  const finished = hasReachedFinalState(now);
  const countdown = splitTime(TARGET - now);
  const parts = [
    ...(countdown.days ? [{ label: countdown.days === 1 ? "día" : "días", value: String(countdown.days).padStart(2, "0"), wide: true }] : []),
    { label: "horas", value: String(countdown.hours).padStart(2, "0") },
    { label: "minutos", value: String(countdown.minutes).padStart(2, "0") },
    { label: "segundos", value: String(countdown.seconds).padStart(2, "0") },
  ];
  const setPreset = (ms: number) => {
    playbackStartRef.current = null; setPlaying(false);
    const value = TARGET + ms;
    setTesting(true); setSimulatedNow(value);
    setManualText(new Date(value - 5 * 60 * 60_000).toISOString().slice(0, 16));
  };
  const submitManual = () => {
    const parsed = Date.parse(`${manualText}:00-05:00`);
    if (Number.isFinite(parsed)) { playbackStartRef.current = null; setPlaying(false); setTesting(true); setSimulatedNow(parsed); }
  };
  const startPlayback = () => {
    setTesting(true); setShowTest(true); setSimulatedNow(getSimulationTime(0));
    playbackStartRef.current = performance.now(); setPlaying(true);
  };
  const cancelPlayback = () => {
    const start = playbackStartRef.current;
    if (start !== null) setSimulatedNow(getSimulationTime(performance.now() - start));
    playbackStartRef.current = null; setPlaying(false);
  };
  const exitTest = () => { playbackStartRef.current = null; setPlaying(false); setTesting(false); setShowTest(false); };

  if (finished) return <main className="final-screen" aria-label="Fin de la cuenta regresiva" />;

  return <main className={`celebration-page${celebration ? " is-celebration" : ""}`}>
    <Fireworks enabled={celebration} intensity={fireworkIntensity} time={now} soundEnabled={soundEnabled} playSound={playSound} />
    <div className="sky-glow sky-glow-one" /><div className="sky-glow sky-glow-two" />
    <header className="topbar">
      <a className="wordmark" href="#inicio" aria-label="Cuenta regresiva 2027"><span className="brand-mark" aria-hidden="true">✦</span></a>
      <div className="header-tools">
        <button className="sync-chip" onClick={() => void sync()} aria-label="Volver a sincronizar la hora" title="Sincronizar">
          <span className={`sync-dot ${syncState}`} />
          <span>{syncState === "internet" ? "HORA SINCRONIZADA" : syncState === "syncing" ? "SINCRONIZANDO" : "HORA LOCAL"}</span>
          <RefreshCw size={13} className={syncState === "syncing" ? "spin" : ""} />
        </button>
        <button className="sound-toggle" onClick={toggleSound} disabled={!soundAvailable} aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "Silenciar fuegos artificiales" : "Activar sonido de los fuegos artificiales"}
          title={!soundAvailable ? "Audio no disponible en este navegador" : soundEnabled ? "Silenciar fuegos" : "Activar sonido de los fuegos"}>
          {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
        <button className="test-trigger" onClick={() => setShowTest((value) => !value)} aria-label="Abrir modo de prueba" title="Modo de prueba"><FlaskConical size={14} /></button>
      </div>
    </header>

    <section id="inicio" className="hero">
      <h1>Recibimos<br /><em>el 2027</em></h1>
      <div className="countdown-wrap" aria-live="off">
        <div className="countdown">
          {parts.map((part) => <Digit key={part.label} label={part.label} value={part.value} wide={part.wide} />)}
          <span className="time-separator">.</span><Digit label="milisegundos" value={String(countdown.millis).padStart(3, "0")} />
        </div>
      </div>
    </section>

    {showTest && <aside className="test-panel" aria-label="Controles de simulación">
      <div className="test-heading"><span><FlaskConical size={14} /> SIMULACIÓN</span><button aria-label="Cerrar modo prueba" onClick={() => setShowTest(false)}>×</button></div>
      <p>Ensaya los instantes sin modificar el reloj del dispositivo.</p>
      <div className="playback-controls">
        <button className="playback-button" onClick={startPlayback} aria-label={playing ? "Reiniciar simulación de dos minutos" : "Reproducir simulación continua desde menos 60 hasta más 60 segundos"}>
          <Play size={12} /> {playing ? "Reiniciar recorrido" : "Reproducir recorrido (2 min)"}
        </button>
        {playing && <button className="stop-playback" onClick={cancelPlayback} aria-label="Detener la simulación"><Square size={11} /> Detener</button>}
      </div>
      <div className="preset-row">
        <button onClick={() => setPreset(-FINAL_COUNTDOWN_WINDOW)}>−10 s</button><button onClick={() => setPreset(0)}>00:00</button><button onClick={() => setPreset(59_999)}>+59,999 s</button><button onClick={() => setPreset(60_000)}>+60 s</button>
      </div>
      <div className="custom-time"><input type="datetime-local" value={manualText} onChange={(event) => setManualText(event.target.value)} aria-label="Hora simulada de Colombia, UTC menos cinco" /><button onClick={submitManual}>Aplicar</button></div>
      <div className="test-actions"><label className="simulation-check"><input type="checkbox" checked={testing} onChange={(event) => { playbackStartRef.current = null; setPlaying(false); setTesting(event.target.checked); if (event.target.checked) setSimulatedNow(TARGET - FINAL_COUNTDOWN_WINDOW); }} /><span><Check size={12} /> Reloj simulado</span></label><button onClick={exitTest} className="reset-button"><RotateCcw size={12} /> Hora real</button></div>
    </aside>}
  </main>;
}
