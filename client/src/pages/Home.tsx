import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarClock, Check, Clock3, ExternalLink, FlaskConical, MapPin, RefreshCw, RotateCcw, Sparkles, Wifi, WifiOff } from "lucide-react";

const TARGET = Date.parse("2027-01-01T05:00:00.000Z");
const CELEBRATION_WINDOW = 60_000;

type SyncState = "syncing" | "internet" | "device";
type TimeParts = { days: number; hours: number; minutes: number; seconds: number; millis: number };

export function splitTime(remainingMs: number): TimeParts {
  const total = Math.max(0, Math.floor(remainingMs));
  const days = Math.floor(total / 86_400_000);
  const hours = Math.floor((total % 86_400_000) / 3_600_000);
  const minutes = Math.floor((total % 3_600_000) / 60_000);
  const seconds = Math.floor((total % 60_000) / 1000);
  return { days, hours, minutes, seconds, millis: total % 1000 };
}

export function isCelebrationTime(now: number): boolean {
  return now >= TARGET - CELEBRATION_WINDOW && now < TARGET + CELEBRATION_WINDOW;
}

export function hasReachedFinalState(now: number): boolean {
  return now >= TARGET + CELEBRATION_WINDOW;
}

function formatClock(date: Date) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(date);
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
        // Try the next public time source; then leave the device clock as fallback.
      }
    }
    throw new Error("No se pudo consultar una fuente de hora de Internet");
  } finally {
    window.clearTimeout(timeout);
  }
}

function Fireworks({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabledRef = useRef(enabled);
  useEffect(() => { enabledRef.current = enabled; }, [enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastLaunch = 0;
    const particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }> = [];
    const colors = ["#f7d77a", "#ffe8b0", "#ef9c6a", "#b2d8ff", "#f6a7c5"];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const burst = () => {
      const x = width * (0.14 + Math.random() * 0.72);
      const y = height * (0.12 + Math.random() * 0.43);
      const count = 48 + Math.floor(Math.random() * 35);
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.1;
        const speed = 1 + Math.random() * 3.6;
        const max = 48 + Math.random() * 46;
        particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: max, max, color, size: 1 + Math.random() * 1.8 });
      }
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, width, height);
      if (enabledRef.current && !document.hidden && now - lastLaunch > 1050 + Math.random() * 550) { burst(); lastLaunch = now; }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.026; p.vx *= 0.993; p.life -= 1;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, p.life / 17) * Math.min(1, p.life / p.max * 2.3);
        ctx.fillStyle = p.color; ctx.shadowBlur = 9; ctx.shadowColor = p.color;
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
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [syncMessage, setSyncMessage] = useState("Consultando fuentes de hora…");
  const [testing, setTesting] = useState(false);
  const [simulatedNow, setSimulatedNow] = useState(TARGET - 65_000);
  const [manualText, setManualText] = useState("2026-12-31T23:59:00");
  const [showTest, setShowTest] = useState(false);
  const [showOfficial, setShowOfficial] = useState(false);
  const sync = useCallback(async () => {
    setSyncState("syncing"); setSyncMessage("Consultando una fuente de hora en Internet…");
    try {
      const internetNow = await fetchInternetTime();
      const localNow = Date.now();
      setOffset(internetNow - localNow); setSyncState("internet"); setLastSynced(localNow);
      setSyncMessage("Hora de Internet sincronizada · zona Colombia UTC−5");
    } catch {
      setOffset(0); setSyncState("device"); setSyncMessage("Sin respuesta de Internet: usando el reloj del dispositivo");
    }
  }, []);

  useEffect(() => { void sync(); const id = window.setInterval(() => void sync(), 5 * 60_000); return () => window.clearInterval(id); }, [sync]);
  useEffect(() => {
    let frame = 0;
    const tick = () => { setRealNow(Date.now()); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, []);

  const now = testing ? simulatedNow : realNow + offset;
  const remaining = TARGET - now;
  const celebration = isCelebrationTime(now);
  const finished = hasReachedFinalState(now);
  const countdown = splitTime(remaining);
  const parts = [
    ...(countdown.days ? [{ label: countdown.days === 1 ? "día" : "días", value: String(countdown.days).padStart(2, "0"), wide: true }] : []),
    { label: "horas", value: String(countdown.hours).padStart(2, "0") },
    { label: "minutos", value: String(countdown.minutes).padStart(2, "0") },
    { label: "segundos", value: String(countdown.seconds).padStart(2, "0") },
  ];
  const offsetFromMidnight = now - TARGET;

  const setPreset = (ms: number) => { const value = TARGET + ms; setTesting(true); setSimulatedNow(value); setManualText(new Date(value - 5 * 60 * 60_000).toISOString().slice(0, 16)); };
  const submitManual = () => { const parsed = Date.parse(`${manualText}:00-05:00`); if (Number.isFinite(parsed)) { setTesting(true); setSimulatedNow(parsed); } };
  const exitTest = () => { setTesting(false); setShowTest(false); };

  if (finished) return <main className="final-screen"><Fireworks enabled={false} />
    <div className="final-orbit" aria-hidden="true" /><div className="final-content">
      <span className="eyebrow"><Sparkles size={15} /> CICLO COMPLETADO</span>
      <h1>La cuenta regresiva<br /><em>se ha apagado.</em></h1>
      <p>Feliz 2027, Tuluá. Esta experiencia terminó aquí; tus archivos y tu dispositivo siguen intactos.</p>
      <button className="button secondary" onClick={() => { setTesting(true); setSimulatedNow(TARGET + 60_000); }}>Volver a ver el cierre de prueba</button>
      <span className="final-foot">CIERRE VISUAL · SOLO EN ESTA PÁGINA</span>
    </div>
  </main>;

  return <main className={`celebration-page${celebration ? " is-celebration" : ""}`}>
    <Fireworks enabled={celebration} />
    <div className="sky-glow sky-glow-one" /><div className="sky-glow sky-glow-two" />
    <header className="topbar">
      <a className="wordmark" href="#inicio" aria-label="Tuluá recibe el 2027"><span className="brand-mark">T<span>·</span></span><span className="brand-name">TULUÁ <i>2027</i></span></a>
      <div className="top-location"><MapPin size={14} /><span>TULUÁ · VALLE DEL CAUCA</span></div>
      <button className="sync-chip" onClick={() => void sync()} aria-label="Volver a sincronizar la hora">
        <span className={`sync-dot ${syncState}`} />{syncState === "internet" ? "HORA SINCRONIZADA" : syncState === "syncing" ? "SINCRONIZANDO" : "HORA DEL DISPOSITIVO"}<RefreshCw size={13} className={syncState === "syncing" ? "spin" : ""} />
      </button>
    </header>

    <section id="inicio" className="hero">
      <div className="hero-kicker"><span className="kicker-line" /><span>UNA NOCHE · UN NUEVO COMIENZO</span><span className="kicker-line" /></div>
      <h1>El Valle espera<br /><em>el primer segundo.</em></h1>
      <p className="hero-copy">Tuluá se prepara para recibir el año que viene.<br className="desktop-break" /> El tiempo corre igual para todos, aquí lo contamos juntos.</p>
      <div className="countdown-wrap" aria-live="off">
        <div className="countdown">
          {parts.map((part) => <Digit key={part.label} label={part.label} value={part.value} wide={part.wide} />)}
          <span className="time-separator">.</span><Digit label="milisegundos" value={String(countdown.millis).padStart(3, "0")} />
        </div>
      </div>
      <div className="count-caption"><span className="caption-line" />FALTAN PARA 2027<span className="caption-line" /></div>

      <div className="midnight-card">
        <div className="midnight-icon"><CalendarClock size={18} strokeWidth={1.5} /></div>
        <div><span className="card-overline">EL CAMBIO DE AÑO</span><strong>Viernes, 1 de enero <i>·</i> 12:00 a. m.</strong></div>
        <div className="midnight-zone">UTC−05:00</div>
      </div>

      <div className={`notice${celebration ? " notice-live" : ""}`}>
        <span className="notice-icon">{celebration ? <Sparkles size={16} /> : <Clock3 size={16} />}</span>
        <span>{celebration ? (now < TARGET ? "¡La celebración comienza ahora!" : "¡Feliz Año Nuevo, Tuluá!") : syncMessage}</span>
        {syncState === "device" && !celebration ? <button onClick={() => setShowOfficial((v) => !v)} className="text-link">Hora del INM <ExternalLink size={12} /></button> : null}
      </div>
      {lastSynced && syncState === "internet" && !testing && <div className="sync-time"><Wifi size={12} /> Ajuste aproximado · actualizado {formatClock(new Date(lastSynced))} hora de Colombia</div>}
      {syncState === "device" && <div className="fallback-note"><WifiOff size={12} /> En modo estático, el widget oficial del INM no expone su hora a otras páginas; se muestra como referencia independiente.</div>}

      {showOfficial && <div className="official-clock"><div className="official-label">RELOJ OFICIAL · INSTITUTO NACIONAL DE METROLOGÍA</div><iframe title="Hora Legal de la República de Colombia — INM" src="https://horalegalnueva.inm.gov.co/inm/" loading="lazy" /></div>}

      {celebration && <div className="celebration-banner"><Sparkles size={15} /> FUEGOS ARTIFICIALES · {offsetFromMidnight < 0 ? "LA CUENTA REGRESIVA FINAL" : "PRIMER MINUTO DE 2027"}</div>}
    </section>

    <div className="landscape-lines" aria-hidden="true"><span /><span /><span /><span /><span /></div>

    <footer className="footer">
      <div className="footer-left"><span className="footer-symbol">✳</span><span>HECHO PARA COMPARTIR ESTE INSTANTE</span></div>
      <div className="footer-middle"><span className="footer-pip" />HORA DE COLOMBIA · {formatClock(new Date(now))}</div>
      <div className="footer-actions"><button className="official-toggle" onClick={() => { setShowOfficial((v) => !v); setShowTest(false); }}><Clock3 size={13} /> HORA LEGAL INM</button><button className="test-toggle" onClick={() => { setShowTest((v) => !v); setShowOfficial(false); }}><FlaskConical size={13} /> {showTest ? "CERRAR PRUEBAS" : "MODO DE PRUEBA"}</button></div>
    </footer>

    {showTest && <aside className="test-panel" aria-label="Controles de simulación">
      <div className="test-heading"><span><FlaskConical size={14} /> SIMULACIÓN</span><button aria-label="Cerrar modo prueba" onClick={() => setShowTest(false)}>×</button></div>
      <p>Ensaya cada transición sin modificar el reloj de tu equipo.</p>
      <div className="preset-row">
        <button onClick={() => setPreset(-60_000)}>−60 s</button><button onClick={() => setPreset(0)}>00:00</button><button onClick={() => setPreset(60_000)}>+60 s</button><button onClick={() => setPreset(61_000)}>+61 s</button>
      </div>
      <div className="custom-time"><input type="datetime-local" value={manualText} onChange={(e) => setManualText(e.target.value)} aria-label="Hora simulada en UTC menos cinco" /><button onClick={submitManual}>Aplicar</button></div>
      <div className="test-actions"><label className="simulation-check"><input type="checkbox" checked={testing} onChange={(e) => { setTesting(e.target.checked); if (e.target.checked) setSimulatedNow(TARGET - 60_000); }} /><span><Check size={12} /> Reloj simulado activo</span></label><button onClick={exitTest} className="reset-button"><RotateCcw size={12} /> Hora real</button></div>
    </aside>}
  </main>;
}
