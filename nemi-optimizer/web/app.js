const { useState, useEffect, useRef } = React;
const html = htm.bind(React.createElement);
let TOKEN = "";
const api = (p, o = {}) => fetch(p, { ...o, headers: { "X-OSC": "1", "X-Token": TOKEN, ...(o.headers || {}) } }).then(r => r.json());
const post = (p, b) => api(p, { method: "POST", body: JSON.stringify(b || {}) });

const P = {
  panel: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  limpieza: "M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6",
  rendimiento: "M13 2 3 14h9l-1 8 10-12h-9l1-8z",
  red: "M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01",
  reparacion: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  diagnostico: "M22 12h-4l-3 9L9 3l-3 9H2",
  consola: "M4 17l6-6-6-6M12 19h8",
  refresh: "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
  play: "M6 4l14 8-14 8z",
  check: "M20 6 9 17l-5-5",
  alert: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01",
  folder: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
  cpu: "M6 6h12v12H6zM9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3",
  ram: "M2 7h20v10H2zM6 7v10M10 7v10M14 7v10M18 7v10M2 20h20",
  disk: "M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11zM6 16h.01M10 16h.01",
  gpu: "M2 7h20v11H2zM6 18v3M18 18v3M7 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 11h3M15 14h3",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2",
  monitor: "M2 3h20v14H2zM8 21h8M12 17v4",
  gauge: "M12 14l4-4M3.34 19a10 10 0 1 1 17.32 0",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  temp: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9.5 12.5l5 5M14.5 12.5l-5 5",
  recycle: "M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.2 9.5M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2.1M14 16l-3 3 3 3M8.3 13.6 7.2 9.5 3.1 10.6M9.3 5.7a1.8 1.8 0 0 1 3.1 0l3.9 6.8M20.4 9.6l-4.1 2.9-1.1-4.1",
  wupdate: "M12 2v13M7 10l5 5 5-5M3 17v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3",
  browser: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  components: "M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  power: "M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10",
  visual: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  gamebar: "M6 12h4M8 10v4M15 13h.01M18 11h.01M17.32 5H6.68a4 4 0 0 0-3.98 3.59L2 15a3 3 0 0 0 5.2 2l1.8-2h6l1.8 2A3 3 0 0 0 22 15l-.7-6.41A4 4 0 0 0 17.32 5z",
  sysmain: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM4.9 4.9l14.2 14.2",
  telemetry: "M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M6.61 6.61A13.53 13.53 0 0 0 1 12s4 8 11 8a9.74 9.74 0 0 0 5.39-1.61M1 1l22 22M14.12 14.12a3 3 0 1 1-4.24-4.24",
  trim: "M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11zM6 16h.01M10 16h.01",
  dns: "M2 2h20v8H2zM2 14h20v8H2zM6 6h.01M6 18h.01",
  net: "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
  ping: "M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16",
  restore: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2",
  sfc: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l2 2 4-4",
  dism: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.3 7 12 12l8.7-5M12 22V12",
  chkdsk: "M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM21 21l-4.35-4.35",
  startup: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2zM9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5",
  heavy: "M3 3v18h18M18 17V9M13 17V5M8 17v-3",
  disk: "M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11zM6 16h.01M10 16h.01",
  battery: "M2 7h16v10H2zM22 11v2M6 10v4M10 10v4",
  min: "M6 9l6 6 6-6",
  max: "M18 15l-6-6-6 6",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  unlock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.9-1M12 15v2",
  usb: "M10 2h4v5h-4zM7 7h10v10a5 5 0 0 1-10 0zM12 11v4",
  w11mct: "M12 2v13M7 10l5 5 5-5M3 17v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3",
  w11page: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  w11folder: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
  w11check: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  x: "M18 6 6 18M6 6l12 12",
};
const Icon = ({ n, s = 18, c = "" }) => html`<svg className=${"ico " + c} width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d=${P[n]}/></svg>`;
const ICONS = new Proxy({}, { get: (_, k) => html`<${Icon} n=${k}/>` });

// Logos de fabricante (detectados del hardware)
function Brand({ text }) {
  const t = (text || "").toLowerCase();
  if (t.includes("windows")) return html`<svg className="blogo" viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M2 4.5 10 3.4v7.8H2zM11 3.3 22 1.8v9.4H11zM2 12.2h8V20l-8-1.1zM11 12.2h11v9.9L11 20.6z"/></svg>`;
  const v = t.includes("amd") || t.includes("radeon") ? "AMD" : t.includes("intel") ? "intel" : t.includes("nvidia") || t.includes("geforce") ? "NVIDIA" : null;
  return v && html`<span className=${"bchip " + v.toLowerCase()}>${v}</span>`;
}

function Clock() {
  const [d, setD] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setD(new Date()), 1000); return () => clearInterval(t); }, []);
  const z = n => String(n).padStart(2, "0");
  const dias = ["DOM", "LUN", "MAR", "MIE", "JUE", "VIE", "SAB"], meses = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  return html`<div className="clock"><${Icon} n="clock" s=${20}/>
    <div><div className="clock-t">${z(d.getHours())}<span className="blink">:</span>${z(d.getMinutes())}<span className="clock-s">${z(d.getSeconds())}</span></div>
    <div className="clock-d">${dias[d.getDay()]} ${z(d.getDate())} ${meses[d.getMonth()]} ${d.getFullYear()}</div></div></div>`;
}

// "HP" + "HP Laptop 14" -> "HP Laptop 14" (muchos fabricantes repiten la marca en el modelo)
const nombrePC = i => {
  const mk = (i?.maker || "").trim(), md = (i?.model || "").trim();
  if (!mk) return md || "Equipo local";
  return md.toLowerCase().startsWith(mk.toLowerCase()) ? md : [mk, md].filter(Boolean).join(" ");
};

const fmtUp = h => { const t = Math.floor(h * 3600); return `${Math.floor(t / 86400)}d ${Math.floor(t % 86400 / 3600)}h ${String(Math.floor(t % 3600 / 60)).padStart(2, "0")}m`; };

function Splash({ pct, setPct, onEnd }) {
  return html`<div className=${"splash" + (pct >= 100 ? " sp-done" : "")}><div className="sp-in">
    <div className="sp-logo"><${Logo} s=${120}/></div>
    <div className="sp-title"><span className="nemi">NEMI</span> OPTIMIZER</div>
    <div className="sp-sub">OPTIMIZACION PARA CUALQUIER PC</div>
    <div className="track sp-track"><${Lizard} once speed=${0.18} onProgress=${setPct} onEnd=${onEnd}/></div>
    <div className="pbar"><i style=${{ width: pct + "%" }}/></div>
    <div className="sp-msg">${pct >= 100 ? "SISTEMA LISTO" : pct < 30 ? "Iniciando motor..." : pct < 65 ? "Escaneando hardware..." : "Cargando modulos de optimizacion..."} ${pct}%</div>
  </div></div>`;
}

// Logo de Nemi (el mismo del asistente NemiDev)
function Logo({ s = 44 }) {
  return html`<img className="logomark" src="nemi-logo.png" width=${s} height=${s} alt="Nemi"/>`;
}
const DESC = {
  limpieza: "Libera espacio en disco eliminando archivos basura, caches y restos de actualizaciones.",
  rendimiento: "Ajustes de Windows para equipos de cualquier generacion: energia, efectos y servicios. Revisa en el Panel cuales recomienda Nemi para tu PC.",
  red: "Soluciona problemas de internet lento, paginas que no cargan y mide tu conexion.",
  reparacion: "Herramientas oficiales de Windows para reparar archivos danados del sistema.",
  diagnostico: "Analiza que esta ralentizando la PC: procesos, inicio, discos y bateria.",
};

// Lagartija vista desde arriba: patas en diagonal, cola ondulante (SMIL) y cuerpo con ondulacion lateral
function Lizard({ done, once, speed = 0.075, onProgress, onEnd }) {
  const ref = useRef(), [phase, setPhase] = useState("walk");
  useEffect(() => {
    let x = -180, last = performance.now(), stopped = false, raf, timer, ph = "walk", acc = 0;
    const set = p => { ph = p; setPhase(p); };
    const loop = now => {
      const el = ref.current; if (!el) return;
      const W = el.parentElement.clientWidth, dt = Math.min(50, now - last); last = now;
      if (once) { acc += dt; onProgress && onProgress(Math.min(99, Math.round(acc / ((W + 190) / speed + 2600) * 100))); }
      if (done) { x = W / 2 - 85; if (ph !== "look") set("look"); }
      else if (ph === "walk") {
        x += dt * speed;
        if (!stopped && x > W / 2 - 85) { stopped = true; set("look"); timer = setTimeout(() => set("walk"), 2600); }
        if (x > W + 10) { if (once) { onEnd && onEnd(); return; } x = -180; stopped = false; }
      }
      el.style.transform = `translateX(${x}px)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [done]);
  const N = "#8cc256";
  // dedos en abanico desde (x,y) hacia el angulo a (grados)
  const toes = (x, y, a) => [-50, -25, 0, 25, 50].map((o, i) => {
    const r = (a + o) * Math.PI / 180, L = i === 2 || i === 3 ? 4.2 : 3.2;
    return `M${x} ${y} l${(Math.cos(r) * L).toFixed(2)} ${(Math.sin(r) * L).toFixed(2)}`; }).join(" ");
  // pata: raiz -> codo/rodilla -> mano/pie
  const leg = (rx, ry, ex, ey, hx, hy, ta, cls) => html`<g className=${"lz-leg " + cls} style=${{ transformOrigin: `${rx}px ${ry}px` }}>
    <path d=${`M${rx} ${ry} L${ex} ${ey} L${hx} ${hy}`} stroke=${N} strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d=${toes(hx, hy, ta)} stroke=${N} strokeWidth=".8" strokeLinecap="round"/></g>`;
  const t1 = "M82 26.8 C60 21.5 30 35 0 30 C30 37 60 26.5 82 33.2Z", t2 = "M82 26.8 C60 32 30 23 0 30 C30 25 60 37 82 33.2Z";
  return html`<div ref=${ref} className=${"lizard " + phase}><svg viewBox="0 0 200 60">
    <defs><linearGradient id="lzf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#123d1a"/><stop offset=".5" stopColor="#1d5e28"/><stop offset="1" stopColor="#0b2610"/></linearGradient></defs>
    <g className="lz-sway">
      ${leg(134, 27, 127, 16, 137, 9, -70, "a")}${leg(92, 33, 101, 45, 93, 52, 110, "a")}
      ${leg(134, 33, 127, 44, 137, 51, 70, "b")}${leg(92, 27, 101, 15, 93, 8, -110, "b")}
      <path fill="url(#lzf)" stroke=${N} strokeWidth=".9" d=${t1}><animate attributeName="d" values=${`${t1};${t2};${t1}`} dur="1.4s" repeatCount="indefinite"/></path>
      <path fill="url(#lzf)" stroke=${N} strokeWidth=".9" d="M76 27.2 C86 26 90 24.5 96 24.5 C104 24.5 110 26 118 26 C126 26 130 24 138 24.5 C144 25 148 27 152 27.3 L152 32.7 C148 33 144 35 138 35.5 C130 36 126 34 118 34 C110 34 104 35.5 96 35.5 C90 35.5 86 34 76 32.8Z"/>
      <path d="M80 30 H150" stroke=${N} strokeWidth=".5" strokeDasharray="1.5 2.5" opacity=".7"/>
      ${[[96, 1], [104, 0], [112, 1], [120, 0], [128, 1], [136, 0]].map(([x, o]) => html`<g key=${x} fill=${N} opacity=".35"><ellipse cx=${x} cy=${27.8 + o} rx="1.8" ry=".9"/><ellipse cx=${x} cy=${32.2 - o} rx="1.8" ry=".9"/></g>`)}
      <g className="lz-head"><g className="lz-look">
        <path fill="url(#lzf)" stroke=${N} strokeWidth=".9" d="M150 27.3 C158 25 166 24 176 25.5 C186 27 194 29 197 30 C194 31 186 33 176 34.5 C166 36 158 35 150 32.7Z"/>
        <path d="M168 30 H190" stroke=${N} strokeWidth=".4" opacity=".5"/>
        <circle cx="177" cy="26.6" r="1.7" fill="#000" stroke=${N} strokeWidth=".6"/><circle cx="177" cy="33.4" r="1.7" fill="#000" stroke=${N} strokeWidth=".6"/>
        <circle cx="193" cy="29.2" r=".4" fill=${N}/><circle cx="193" cy="30.8" r=".4" fill=${N}/>
        <path className="lz-tongue" d="M197 30 h7 l2.5 -2 M204 30 l2.5 2" stroke="#ff4d6d" strokeWidth=".9" fill="none" strokeLinecap="round"/>
      </g></g></g></svg></div>`;
}

function Gauge({ value }) {
  const r = 62, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value || 0));
  return html`<svg className="gauge" viewBox="0 0 150 150">
    <circle cx="75" cy="75" r=${r} stroke="#1f2a1d" strokeWidth="10" fill="none"/>
    <circle cx="75" cy="75" r=${r} stroke="#8cc256" strokeWidth="10" fill="none" strokeLinecap="round"
      strokeDasharray=${c} strokeDashoffset=${c * (1 - v / 100)} transform="rotate(-90 75 75)"
      style=${{ transition: "stroke-dashoffset 1.2s ease", filter: "drop-shadow(0 0 6px rgba(140,194,86,.55))" }}/>
    <text x="75" y="80" textAnchor="middle" fill="#eef4ef" fontSize="34" fontWeight="700" fontFamily="Segoe UI, sans-serif">${Math.round(v)}</text>
    <text x="75" y="102" textAnchor="middle" fill="#8cc256" fontSize="10" letterSpacing="2">SALUD</text></svg>`;
}

function Stat({ t, v, s, p, i, ic, brand }) {
  return html`<div className="stat" style=${{ animationDelay: i * 60 + "ms" }}>
    <span className="stat-ic">${brand && html`<${Brand} text=${brand}/>`}${ic && html`<${Icon} n=${ic} s=${22}/>`}</span><b>${t}</b><div className="v" title=${v}>${v ?? "-"}</div>
    ${s && html`<div className="s" title=${s}>${s}</div>`}
    ${p != null && html`<div className="meter"><i className=${p > 80 ? "hi" : ""} style=${{ width: p + "%" }}/></div>`}</div>`;
}

function Line({ l }) {
  const c = l.startsWith(">>") ? "h" : l.includes("[OK]") ? "ok" : /AVISO|ERROR/.test(l) ? "w" : "m";
  return html`<div className=${c}>${l}</div>`;
}

function UsbPage({ run, busy, Card, list, notify }) {
  const [lock, setLock] = useState(null), [pin, setPin] = useState(""), [pin2, setPin2] = useState(""), [err, setErr] = useState(""), [data, setData] = useState(null), [, force] = useState(0);
  const check = () => api("/api/lock").then(setLock);
  useEffect(() => { check(); }, []);
  useEffect(() => {
    if (!lock?.unlocked) return;
    const load = () => api("/api/usb").then(d => d.drives && setData(d)).catch(() => {});
    load(); const t = setInterval(load, 4000); return () => clearInterval(t);
  }, [lock]);
  async function submit(e) {
    e.preventDefault(); setErr("");
    if (!lock.hasPin && pin !== pin2) return setErr("Los PIN no coinciden");
    const r = await post(lock.hasPin ? "/api/lock/unlock" : "/api/lock/setup", { pin });
    if (r.token) { TOKEN = r.token; setPin(""); setPin2(""); notify("Seccion desbloqueada"); check(); force(x => x + 1); } else setErr(r.error);
  }
  async function relock() { await post("/api/lock/lock"); TOKEN = ""; setData(null); check(); force(x => x + 1); }
  if (!lock) return html`<div className="page"><div className="boot">VERIFICANDO<span className="cur">_</span></div></div>`;
  if (!lock.unlocked) return html`<div className="page lockpage"><form className="lockbox" onSubmit=${submit}>
    <div className="lock-ic"><${Icon} n="lock" s=${46}/></div>
    <h2>SECCION PROTEGIDA</h2><p>Instalacion de sistema operativo. ${lock.hasPin ? "Ingrese su PIN para continuar." : "Cree un PIN (4 a 12 digitos) para proteger esta seccion."}</p>
    <input className="pin" type="password" inputMode="numeric" maxLength="12" autoFocus placeholder="PIN" value=${pin} onInput=${e => setPin(e.target.value.replace(/\D/g, ""))}/>
    ${!lock.hasPin && html`<input className="pin" type="password" inputMode="numeric" maxLength="12" placeholder="Confirmar PIN" value=${pin2} onInput=${e => setPin2(e.target.value.replace(/\D/g, ""))}/>`}
    ${err && html`<div className="pin-err"><${Icon} n="alert" s=${14}/> ${err}</div>`}
    <button className="big" type="submit"><${Icon} n="unlock" s=${18}/> ${lock.hasPin ? "DESBLOQUEAR" : "CREAR PIN"}</button></form></div>`;
  const drives = data?.drives || [];
  return html`<div className="page">
    <div className="ph"><div><h1><${Brand} text="windows"/> WINDOWS 11 → USB</h1><p>Cree una memoria USB de instalacion de Windows 11 para instalarla en otra PC, usando la herramienta oficial de Microsoft.</p></div>
      <button className="btn" onClick=${relock}><${Icon} n="lock" s=${14}/> Bloquear seccion</button></div>
    <div className="warnbar"><${Icon} n="alert" s=${15}/> La memoria USB (minimo 8 GB) sera BORRADA por completo al crear el instalador. Haga copia de sus archivos antes.</div>
    <div className="hero">
      <div className="boost"><h2><${Icon} n="usb" s=${22}/> PASOS</h2>
        <ol className="steps"><li>Conecte una memoria USB de 8 GB o mas.</li><li>Pulse <b>Descargar instalador</b> (se guarda en la carpeta windows11 y se abre).</li>
        <li>En el asistente elija <b>Unidad flash USB</b> y seleccione su memoria, o <b>Archivo ISO</b> para guardar el sistema en la carpeta windows11.</li>
        <li>En la otra PC: arranque desde el USB (F12 / F9 / ESC al encender) e instale.</li></ol>
        <button className="big" disabled=${busy} onClick=${() => run(["w11mct"])}><${Icon} n="w11mct" s=${18}/> DESCARGAR INSTALADOR</button></div>
      <div className="score usbs"><div className="pc-id"><${Icon} n="usb" s=${20}/><div><div className="pc-name">MEMORIAS USB</div><div className="pc-model">Deteccion automatica</div></div></div>
        ${!data ? html`<div className="lbl">Buscando...</div>` : drives.length ? drives.map(d => html`<div key=${d.n} className=${"usb-item" + (d.gb < 7.5 ? " small" : "")}>
          <${Icon} n="usb" s=${18}/><div><b>${d.name}</b><div className="pc-model">${d.letters ? d.letters + ": · " : ""}${d.gb} GB ${d.gb < 7.5 ? "· muy pequena (min 8 GB)" : "· apta"}</div></div></div>`)
          : html`<div className="lbl">NINGUNA USB CONECTADA</div>`}
        <div className="pc-id files"><${Icon} n="w11folder" s=${18}/><div><div className="pc-model">Carpeta windows11:</div>
          ${(data?.files || []).length ? data.files.map(f => html`<div key=${f.name} className="pc-model">· ${f.name} (${f.mb} MB)</div>`) : html`<div className="pc-model">vacia</div>`}</div></div></div>
    </div>
    <div className="cards">${list.map(Card)}</div></div>`;
}

function App() {
  const [tab, setTab] = useState("panel");
  const [info, setInfo] = useState(null);
  const [meta, setMeta] = useState(null);
  const [sel, setSel] = useState({});
  const [job, setJob] = useState(null);
  const [dock, setDock] = useState(false);
  const [mini, setMini] = useState(false);
  const [results, setResults] = useState({});
  const [toast, setToast] = useState(null);
  const [runIds, setRunIds] = useState([]);
  const [bootPct, setBootPct] = useState(0);
  // ?nosplash salta la animacion de inicio (util para pruebas y capturas)
  const [ready, setReady] = useState(new URLSearchParams(location.search).has("nosplash"));
  const booted = ready && info;
  const termRef = useRef(), miniRef = useRef();
  const busy = job && !job.done;

  const loadInfo = () => api("/api/info").then(setInfo).catch(() => {});
  useEffect(() => {
    api("/api/actions").then(setMeta); loadInfo();
    // tiempo real: metricas ligeras cada segundo (tambien sirve de ping)
    const t = setInterval(() => api("/api/live").then(l => setInfo(i => ({ ...(i || {}), ...l }))).catch(() => {}), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { [termRef, miniRef].forEach(r => r.current && (r.current.scrollTop = 1e9)); }, [job]);

  const notify = m => { setToast(m); setTimeout(() => setToast(null), 3000); };
  async function run(ids) {
    if (busy || !ids.length) return;
    setRunIds(ids); setJob(null); setDock(true); setMini(false);
    const r = await post("/api/run", { ids });
    if (!r.job) { setDock(false); return notify(r.error || "Error"); }
    const id = r.job;
    const poll = setInterval(async () => {
      const j = await api("/api/job/" + id); setJob(j);
      if (j.done) {
        clearInterval(poll); setResults(r => ({ ...r, ...j.results })); setRunIds([]); loadInfo();
        const ok = Object.values(j.results).filter(Boolean).length;
        notify(`Completado: ${ok}/${j.total} tareas correctas`);
      }
    }, 600);
  }

  if (!meta || !booted) return html`<${Splash} pct=${bootPct >= 100 && !info ? 99 : bootPct} setPct=${setBootPct} onEnd=${() => { setBootPct(100); setTimeout(() => setReady(true), 1100); }}/>`;
  const byCat = c => meta.actions.filter(a => a.cat === c);
  const toggle = id => setSel(s => ({ ...s, [id]: !s[id] }));
  const ru = info && info.ramTotal ? Math.round((info.ramTotal - info.ramFree) / info.ramTotal * 100) : null;
  const du = info && info.diskUsed ? Math.round(info.diskUsed / (info.diskUsed + info.diskFree) * 100) : null;
  const health = info ? 100 - ((info.load || 0) * .3 + (ru || 0) * .4 + (du || 0) * .3) * .7 : 0;
  // Perfil del equipo calculado en el servidor; si no llego, se usa la lista rapida de siempre
  const prof = info?.profile, recIds = prof?.rec?.length ? prof.rec : meta.quick;

  const Card = (a, i) => html`<div key=${a.id} style=${{ animationDelay: i * 50 + "ms" }}
      className=${"card" + (sel[a.id] ? " sel" : "") + (busy && job.current === a.name ? " run" : "")} onClick=${() => toggle(a.id)}>
    <div className="top"><span className="tile"><${Icon} n=${P[a.id] ? a.id : a.cat} s=${20}/></span><h3>${a.name}</h3><span className="chk">${sel[a.id] ? html`<${Icon} n="check" s=${13}/>` : ""}</span></div>
    <p>${a.desc}</p>
    <div className="bot"><span><span className=${"tag " + a.time}>${a.time}</span>
      ${a.id in results && html`<span className=${"st " + (results[a.id] ? "ok" : "bad")}><${Icon} n=${results[a.id] ? "check" : "alert"} s=${12}/> ${results[a.id] ? "hecho" : "revisar"}</span>`}</span>
      <button className="btn" disabled=${busy} onClick=${e => { e.stopPropagation(); run([a.id]); }}><${Icon} n="play" s=${12}/> Ejecutar</button></div></div>`;

  const catPage = c => {
    const list = byCat(c), ids = list.filter(a => sel[a.id]).map(a => a.id);
    return html`<div className="page" key=${c}>
      <div className="ph"><div><h1>${ICONS[c]} ${meta.cats[c].toUpperCase()}</h1><p>${DESC[c]}</p></div>
        <div className="toolbar">
          <button className="btn" onClick=${() => setSel(s => { const n = { ...s }; list.forEach(a => n[a.id] = true); return n; })}>Seleccionar todo</button>
          <button className="btn" onClick=${() => setSel(s => { const n = { ...s }; list.forEach(a => n[a.id] = false); return n; })}>Limpiar</button>
          <button className="btn solid" disabled=${busy || !ids.length} onClick=${() => run(ids)}>Ejecutar seleccion (${ids.length})</button></div></div>
      ${c === "reparacion" && html`<div className="warnbar">⚠ SFC y DISM pueden tardar entre 10 y 30 minutos. Puede seguir usando la app mientras trabajan.</div>`}
      <div className="cards">${list.map(Card)}</div></div>`;
  };

  const panel = html`<div className="page" key="panel">
    <div className="ph"><div><h1>${ICONS.panel} PANEL DEL SISTEMA</h1><p><span className="live-dot"/>EN VIVO · Monitoreo del equipo cada segundo.</p></div>
      <${Clock}/></div>
    ${info && !info.admin && html`<div className="warnbar"><${Icon} n="alert" s=${15}/> Sin permisos de administrador: varias funciones no podran aplicarse. Abra NEMI OPTIMIZER con clic derecho → Ejecutar como administrador.</div>`}
    <div className="hero">
      <div className="boost"><div className="ring"/><div className="ring r2"/>
        <h2><${Icon} n="shield" s=${22}/> OPTIMIZACION RECOMENDADA</h2>
        ${prof && html`<div className=${"perfil " + prof.level}><span className="perfil-tag">${prof.label}</span>
          <span className="perfil-why">${prof.reasons.join(" · ")}</span></div>`}
        <p>Nemi analizo tu equipo y eligio solo los ajustes que le convienen (1-3 minutos). Primero crea un punto de restauracion para que puedas revertir cualquier cambio.</p>
        <ul>${recIds.map(id => html`<li key=${id}>${meta.actions.find(a => a.id === id)?.name}</li>`)}</ul>
        <button className="big" disabled=${busy} onClick=${() => run(recIds)}><${Icon} n=${busy ? "refresh" : "rendimiento"} s=${18} c=${busy ? "spin" : ""}/> ${busy ? "TRABAJANDO..." : "OPTIMIZAR MI PC"}</button></div>
      <div className="score">
        <div className="pc-id"><${Icon} n="monitor" s=${20}/><div><div className="pc-name">MI EQUIPO</div>
          <div className="pc-model">${nombrePC(info)}</div></div></div>
        <div className="score-row"><${Gauge} value=${health}/>
          ${info?.bat != null ? html`<div className="batt">
            <div className=${"batt-body" + (info.bat < 20 ? " low" : "")}><i style=${{ height: info.bat + "%" }}/>${info.charging && html`<span className="bolt"><${Icon} n="rendimiento" s=${22}/></span>`}</div>
            <div className="batt-pct">${info.bat}%</div><div className="lbl">${info.charging ? (info.bat >= 100 ? "CARGADA" : "CARGANDO") : "EN BATERIA"}</div>
            ${!info.charging && info.batMin != null && html`<div className="lbl">~${Math.floor(info.batMin / 60)}h ${info.batMin % 60}m restantes</div>`}</div>`
          : html`<div className="batt"><${Icon} n="power" s=${34}/><div className="lbl">CORRIENTE<br/>ALTERNA</div></div>`}</div>
        <div className="lbl">INDICE DE SALUD (CPU, RAM y DISCO)</div></div>
    </div>
    <div className="stats">${info ? [
      ["SISTEMA", info.os, info.admin ? "Administrador: SI" : "Administrador: NO", null, null, info.os],
      ["PROCESADOR", info.cpu, info.cores + " nucleos logicos", null, null, info.cpu],
      ["USO CPU", (info.load ?? 0) + "%", (info.procs || "-") + " procesos", info.load, "gauge"],
      ["MEMORIA RAM", (info.ramTotal - info.ramFree).toFixed(1) + " / " + info.ramTotal + " GB", ru + "% en uso", ru, "ram"],
      ["DISCO C:", info.diskFree + " GB libres", "Usado " + info.diskUsed + " GB", du, "disk"],
      ["GRAFICOS", info.gpu, "Adaptador principal", null, /amd|radeon|intel|nvidia|geforce/i.test(info.gpu || "") ? null : "gpu", info.gpu],
    ].map((s, i) => html`<${Stat} key=${i} i=${i} t=${s[0]} v=${s[1]} s=${s[2]} p=${s[3]} ic=${s[4]} brand=${s[5]}/>`) : html`<${Stat} t="ESCANEANDO" v="Leyendo hardware..."/>`}</div>
  </div>`;

  const consola = html`<div className="page" key="consola">
    <div className="ph"><div><h1>${ICONS.consola} CONSOLA</h1><p>Salida completa de la ultima tarea. Cada ejecucion se guarda en la carpeta logs.</p></div>
      <div className="toolbar"><button className="btn" onClick=${() => post("/api/openlogs")}><${Icon} n="folder" s=${14}/> Abrir carpeta de logs</button>
      <button className="btn" onClick=${() => setDock(true)}><${Icon} n="diagnostico" s=${14}/> Mostrar monitor</button></div></div>
    <div className="term" ref=${termRef}>${job ? job.log.map((l, i) => html`<${Line} key=${i} l=${l}/>`) : html`<div className="m">Sin tareas ejecutadas todavia.<span className="cur">_</span></div>`}</div></div>`;

  const tabs = ["panel", ...Object.keys(meta.cats).filter(c => c !== "usb"), "consola"];
  const label = t => t === "panel" ? "Panel" : t === "consola" ? "Consola" : meta.cats[t];
  return html`<div className="app">
    <aside><div className="brand"><${Logo}/><div><div className="logo"><span className="nemi">NEMI</span></div><div className="ver">OPTIMIZER · v3.0</div></div></div>
      <nav className="nav">${tabs.map(t => html`<button key=${t} className=${tab === t ? "on" : ""} onClick=${() => setTab(t)}>
        <span className="ic">${ICONS[t]}</span>${label(t)}${meta.cats[t] && html`<span className="cnt">${byCat(t).length}</span>`}</button>`)}</nav>
      <button className=${"w11card" + (tab === "usb" ? " on" : "")} onClick=${() => setTab("usb")}>
        <span className="w11-lock"><${Icon} n=${TOKEN ? "unlock" : "lock"} s=${15}/></span>
        <${Brand} text="windows"/><div className="w11-t">WINDOWS 11</div><div className="w11-s">Instalador en USB</div>
        <div className="w11-bar"><${Icon} n="usb" s=${14}/> ${TOKEN ? "Desbloqueado" : "Protegido con PIN"}</div></button></aside>
    <main>${tab === "panel" ? panel : tab === "consola" ? consola : tab === "usb" ? html`<${UsbPage} key="usb" run=${run} busy=${busy} Card=${Card} list=${byCat("usb")} notify=${notify}/>` : catPage(tab)}</main>
    ${dock && job !== undefined && html`<div className="dock">
      <div className="hd"><span>${busy || !job ? "● PROCESANDO" : "✓ COMPLETADO"}</span><span>
        <button title="Ver consola" onClick=${() => setTab("consola")}><${Icon} n="consola" s=${14}/></button>
        <button title="Minimizar" onClick=${() => setMini(!mini)}><${Icon} n=${mini ? "max" : "min"} s=${14}/></button>
        <button title="Cerrar" disabled=${busy} onClick=${() => setDock(false)}><${Icon} n="x" s=${14}/></button></span></div>
      <div className="bd"><div className="track"><${Lizard} done=${job && job.done}/></div>
        <div className="cur-task">${job ? (job.done ? "Todas las tareas finalizaron" : "▸ " + (job.current || "Iniciando...")) : "Iniciando..."}</div>
        <div className="pbar"><i style=${{ width: (job ? job.progress : 2) + "%" }}/></div>
        <div className="pnum"><span>${runIds.length || job?.total || 0} tareas</span><span>${job ? job.progress : 0}%</span></div>
        ${!mini && html`<div className="mini" ref=${miniRef} style=${{ marginTop: 10 }}>${job ? job.log.slice(-40).join("\n") : ""}</div>`}</div></div>`}
    ${toast && html`<div className="toast">${toast}</div>`}
  </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App}/>`);
