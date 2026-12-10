import React from 'react';
import {
  AbsoluteFill, Audio, Easing, Sequence, interpolate, random, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { GROUPS } from './words';

export const FPS = 30;
export const DURATION = Math.round(47.5 * FPS);

const C = {
  ink: '#0c0906', brown: '#2a1c10', paper: '#efe2c4', gold: '#d6a84c',
  goldHi: '#f6dc96', red: '#c2412a', ember: '#ff8a3c', river: '#1d4a63',
};
const AMIRI = 'Amiri, serif';
const CAIRO = 'Cairo, sans-serif';
const s = (sec: number) => Math.round(sec * FPS);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const fadeIO = (f: number, len: number, inF = 8, outF = 8) =>
  interpolate(f, [0, inF, len - outF, len], [0, 1, 1, 0], clamp);
const ease = Easing.bezier(0.22, 1, 0.36, 1);

// ---------- shared pieces ----------
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: 'overlay', opacity: 0.22, pointerEvents: 'none' }}>
      <svg width="100%" height="100%">
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 6} /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};
const Vignette: React.FC<{ color?: string }> = ({ color = '#000' }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, transparent 45%, ${color} 100%)`, opacity: 0.85 }} />
);
const Title: React.FC<{ text: string; at: number; y: number; size: number; color?: string; glow?: boolean; font?: string; weight?: number }> =
  ({ text, at, y, size, color = C.paper, glow, font = AMIRI, weight = 700 }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const p = spring({ frame: f - at, fps, config: { damping: 16, stiffness: 120 } });
    return (
      <div style={{
        position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', direction: 'rtl',
        fontFamily: font, fontWeight: weight, fontSize: size, color, lineHeight: 1.25,
        opacity: interpolate(f - at, [0, 10], [0, 1], clamp),
        transform: `translateY(${(1 - p) * 60}px) scale(${0.92 + 0.08 * p})`,
        textShadow: glow ? `0 0 30px ${C.gold}aa, 0 0 80px ${C.gold}66, 0 6px 20px #000` : '0 6px 24px #000c',
      }}>{text}</div>
    );
  };

// ---------- scene 1: the black river ----------
const River: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const dark = interpolate(f, [s(1.5), s(4.5)], [0, 1], clamp);
  const mix = (a: string, b: string, k: number) => {
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`;
  };
  const waves = Array.from({ length: 9 }, (_, i) => {
    const base = 900 + i * 120;
    let d = `M -50 ${base}`;
    for (let x = -50; x <= 1130; x += 30) {
      d += ` L ${x} ${base + Math.sin(x / 140 + t * 1.4 + i) * (14 + i * 2) + Math.sin(x / 60 - t * 2 + i * 2) * 5}`;
    }
    d += ' L 1130 1990 L -50 1990 Z';
    return <path key={i} d={d} fill={mix(['#2a6584', '#1f5571', '#18465e'][i % 3], ['#16161c', '#101014', '#0b0b0e'][i % 3], dark)} opacity={0.55} />;
  });
  const pages = Array.from({ length: 7 }, (_, i) => {
    const x = 1150 - ((t * (60 + i * 12) + i * 170) % 1300);
    const y = 980 + i * 110 + Math.sin(t * 2 + i) * 12;
    const sink = interpolate(f, [s(3.5 + i * 0.2), s(6)], [1, 0.25], clamp);
    return (
      <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(t + i) * 12 + i * 20})`} opacity={sink}>
        <rect x={-55} y={-38} width={110} height={76} fill={C.paper} rx={3} />
        {[0, 1, 2, 3].map(l => <rect key={l} x={-42} y={-24 + l * 15} width={84 - (l % 2) * 25} height={4} fill="#6b5536" />)}
      </g>
    );
  });
  const blots = Array.from({ length: 6 }, (_, i) => {
    const st = s(2.4 + i * 0.4);
    const r = interpolate(f, [st, st + s(3)], [0, 160 + i * 40], { ...clamp, easing: ease });
    return <circle key={i} cx={150 + random(`bx${i}`) * 780} cy={1000 + random(`by${i}`) * 700} r={r} fill="#000" opacity={0.6} filter="url(#blur)" />;
  });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 1, 8), background: `linear-gradient(${mix('#0f2533', '#070709', dark)}, ${C.ink})` }}>
      <svg width={1080} height={1920}>
        <defs><filter id="blur"><feGaussianBlur stdDeviation="40" /></filter></defs>
        {/* moon */}
        <circle cx={760} cy={420} r={90} fill="#f4e6c4" opacity={0.85 - dark * 0.5} />
        <circle cx={760} cy={420} r={220} fill="#f4e6c4" opacity={0.06} />
        {waves}{blots}{pages}
      </svg>
      <Title text="نهر… لونه حبر؟" at={s(1.3)} y={560} size={128} />
      <Title text="دجلة · بغداد" at={s(2.3)} y={740} size={52} color={C.gold} font={CAIRO} weight={600} />
    </AbsoluteFill>
  );
};

// ---------- scene 2: the round city ----------
const Baghdad: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const draw = (start: number, dur = 1.4) => interpolate(f, [s(start), s(start + dur)], [1, 0], { ...clamp, easing: ease });
  const zoom = interpolate(f, [0, len], [1.45, 1.0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const titleAt = s(11.6 - 6.2);
  const dim = interpolate(f, [titleAt - 5, titleAt + 10], [1, 0.35], clamp);
  const ring = (r: number, st: number, w: number, col = C.gold) => {
    const c = 2 * Math.PI * r;
    return <circle cx={0} cy={0} r={r} fill="none" stroke={col} strokeWidth={w} strokeDasharray={c} strokeDashoffset={c * draw(st)} />;
  };
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 8, 8), background: `radial-gradient(circle at 50% 42%, #3a2814, ${C.ink} 75%)` }}>
      <svg width={1080} height={1920} style={{ opacity: dim }}>
        <g transform={`translate(540 980) scale(${zoom}) rotate(${interpolate(f, [0, len], [-8, 0])})`}>
          {/* Tigris */}
          <path d="M 520 -900 C 380 -500, 600 -200, 470 100 S 420 700, 560 1000" fill="none" stroke={C.river} strokeWidth={70} opacity={0.8}
            strokeDasharray={2200} strokeDashoffset={2200 * draw(0, 1.8)} />
          {ring(400, 0.3, 10)}{ring(360, 0.6, 4)}{ring(250, 0.9, 3, '#a7823a')}{ring(120, 1.2, 6)}
          {[45, 135, 225, 315].map((a, i) => {
            const rad = (a * Math.PI) / 180;
            const p = 1 - draw(1.5 + i * 0.15, 0.8);
            return (
              <g key={a}>
                <line x1={Math.cos(rad) * 120} y1={Math.sin(rad) * 120} x2={Math.cos(rad) * (120 + 330 * p)} y2={Math.sin(rad) * (120 + 330 * p)} stroke={C.gold} strokeWidth={6} />
                <rect x={Math.cos(rad) * 400 - 22} y={Math.sin(rad) * 400 - 22} width={44} height={44} fill={C.goldHi} opacity={p} transform={`rotate(${a} ${Math.cos(rad) * 400} ${Math.sin(rad) * 400})`} />
              </g>
            );
          })}
          {Array.from({ length: 48 }, (_, i) => {
            const a = (i / 48) * Math.PI * 2;
            const p = interpolate(f, [s(1.8) + i, s(2.2) + i], [0, 1], clamp);
            return <rect key={i} x={Math.cos(a) * 300 - 9} y={Math.sin(a) * 300 - 9} width={18} height={18} fill="#8a6a30" opacity={p} transform={`rotate(${(a * 180) / Math.PI} ${Math.cos(a) * 300} ${Math.sin(a) * 300})`} />;
          })}
          <circle r={interpolate(f, [s(1.6), s(2.4)], [0, 60], { ...clamp, easing: ease })} fill={C.goldHi} />
          <circle r={interpolate(f, [titleAt - 10, titleAt + 20], [60, 380], { ...clamp, easing: ease })} fill={C.goldHi} opacity={interpolate(f, [titleAt - 10, titleAt + 25], [0, 0.25], clamp)} />
        </g>
      </svg>
      <Title text="بغداد" at={s(8.1 - 6.2)} y={250} size={110} color={C.paper} />
      <Title text="عاصمة الدنيا" at={s(8.9 - 6.2)} y={400} size={54} color={C.gold} font={CAIRO} weight={600} />
      <Title text="بيت الحكمة" at={titleAt} y={840} size={210} color={C.goldHi} glow />
    </AbsoluteFill>
  );
};

// ---------- scene 3: translation ----------
const Translation: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = 12.75;
  const merge = s(15.7 - base);
  const chips = [
    { t: 'اليونان', sub: 'ΣΟΦΙΑ', at: 13.68, x: 290, y: 560 },
    { t: 'الفرس', sub: 'فارس', at: 14.32, x: 790, y: 760 },
    { t: 'الهند', sub: '٠ ١ ٢ ٣', at: 14.96, x: 330, y: 980 },
  ];
  const m = interpolate(f, [merge, merge + 14], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const book = spring({ frame: f - merge - 10, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 8, 6), background: `radial-gradient(circle at 50% 45%, #3b2a16, ${C.ink} 80%)` }}>
      {chips.map((c, i) => {
        const p = spring({ frame: f - s(c.at - base), fps, config: { damping: 14 } });
        const x = interpolate(m, [0, 1], [c.x, 540]);
        const y = interpolate(m, [0, 1], [c.y, 820]);
        return (
          <div key={i} style={{
            position: 'absolute', left: x - 200, top: y - 95, width: 400, height: 190, borderRadius: 24,
            background: '#1c140bdd', border: `3px solid ${C.gold}`, direction: 'rtl', textAlign: 'center',
            transform: `scale(${p * (1 - m * 0.7)}) rotate(${(1 - p) * (i - 1) * 20}deg)`, opacity: 1 - m,
            boxShadow: `0 20px 60px #000a, 0 0 40px ${C.gold}33`,
          }}>
            <div style={{ fontFamily: AMIRI, fontWeight: 700, fontSize: 78, color: C.paper, marginTop: 14 }}>{c.t}</div>
            <div style={{ fontFamily: AMIRI, fontSize: 40, color: C.gold, marginTop: -12, letterSpacing: 6 }}>{c.sub}</div>
          </div>
        );
      })}
      {/* merged book */}
      <div style={{ position: 'absolute', left: 540 - 230, top: 820 - 170, width: 460, height: 340, transform: `scale(${book})`, opacity: book }}>
        <svg width={460} height={340} viewBox="0 0 460 340">
          <path d="M230 40 C 160 10, 60 10, 10 30 L 10 320 C 60 300, 160 300, 230 330 Z" fill={C.paper} />
          <path d="M230 40 C 300 10, 400 10, 450 30 L 450 320 C 400 300, 300 300, 230 330 Z" fill="#e2d2ae" />
          <line x1={230} y1={40} x2={230} y2={330} stroke="#7a5f38" strokeWidth={4} />
          {Array.from({ length: 8 }, (_, l) => (
            <g key={l}>
              <rect x={40} y={70 + l * 30} width={160 - (l % 3) * 30} height={6} rx={3} fill="#6b5536" opacity={interpolate(f, [merge + 20 + l * 2, merge + 26 + l * 2], [0, 1], clamp)} />
              <rect x={260 + (l % 3) * 30} y={70 + l * 30} width={160 - (l % 3) * 30} height={6} rx={3} fill="#6b5536" opacity={interpolate(f, [merge + 22 + l * 2, merge + 28 + l * 2], [0, 1], clamp)} />
            </g>
          ))}
        </svg>
        <div style={{ position: 'absolute', inset: -60, borderRadius: '50%', boxShadow: `0 0 120px 30px ${C.gold}55`, zIndex: -1 }} />
      </div>
      <Title text="← العربية →" at={merge + 18} y={1050} size={96} color={C.goldHi} glow />
      <Title text="حركة الترجمة" at={4} y={250} size={64} color={C.gold} font={CAIRO} weight={800} />
    </AbsoluteFill>
  );
};

// ---------- scene 4: weight in gold ----------
const Scale: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const base = 17.1;
  const coinStart = s(19.6 - base);
  const N = 22;
  const landed = (i: number) => coinStart + i * 2.2 + 14;
  const count = Array.from({ length: N }, (_, i) => (f >= landed(i) ? 1 : 0)).reduce<number>((a, b) => a + b, 0);
  const target = interpolate(count, [0, N], [16, 0]);
  const wobble = count > 0 && count < N ? Math.sin(f / 2) * 1.2 : count === N ? Math.sin(f / 3) * Math.max(0, 2 - (f - landed(N - 1)) / 10) : 0;
  const angle = target + wobble; // positive = left (book) side down
  const px = 540, py = 700, arm = 330;
  const rad = (angle * Math.PI) / 180;
  const L = { x: px - arm * Math.cos(rad), y: py + arm * Math.sin(rad) };
  const R = { x: px + arm * Math.cos(rad), y: py - arm * Math.sin(rad) };
  const pan = (p: { x: number; y: number }, children: React.ReactNode) => (
    <g>
      <line x1={p.x} y1={p.y} x2={p.x - 110} y2={p.y + 260} stroke={C.gold} strokeWidth={3} />
      <line x1={p.x} y1={p.y} x2={p.x + 110} y2={p.y + 260} stroke={C.gold} strokeWidth={3} />
      <path d={`M ${p.x - 140} ${p.y + 260} Q ${p.x} ${p.y + 330} ${p.x + 140} ${p.y + 260} Z`} fill={C.gold} />
      {children}
    </g>
  );
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 8, 6), background: `radial-gradient(circle at 50% 40%, #44301a, ${C.ink} 78%)` }}>
      <svg width={1080} height={1920}>
        <rect x={px - 10} y={py} width={20} height={620} fill="#8a6a30" />
        <path d={`M ${px - 160} 1340 L ${px + 160} 1340 L ${px + 110} 1300 L ${px - 110} 1300 Z`} fill="#8a6a30" />
        <circle cx={px} cy={py} r={22} fill={C.goldHi} />
        <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={C.goldHi} strokeWidth={14} strokeLinecap="round" />
        {pan(L, (
          <g transform={`translate(${L.x} ${L.y + 205})`}>
            <rect x={-80} y={-10} width={160} height={58} rx={6} fill="#7a2f22" />
            <rect x={-72} y={-4} width={144} height={46} rx={4} fill={C.paper} />
            <rect x={-80} y={-10} width={18} height={58} fill="#5a2018" />
          </g>
        ))}
        {pan(R, (
          <g>
            {Array.from({ length: N }, (_, i) => {
              const st = coinStart + i * 2.2;
              const col = i % 5, row = Math.floor(i / 5);
              const tx = R.x - 90 + col * 45 + (row % 2) * 20, ty = R.y + 238 - row * 16;
              const y = interpolate(f, [st, st + 14], [ty - 700, ty], { ...clamp, easing: Easing.in(Easing.quad) });
              return f >= st ? <ellipse key={i} cx={tx} cy={y} rx={24} ry={10} fill={C.goldHi} stroke="#9a7428" strokeWidth={3} /> : null;
            })}
          </g>
        ))}
      </svg>
      <Title text="المأمون" at={s(18.6 - base)} y={240} size={120} />
      <Title text="وزن الكتاب… ذهب" at={s(20.5 - base)} y={470} size={90} color={C.goldHi} glow />
      <Title text="(كما تقول الروايات)" at={s(17.4 - base)} y={380} size={40} color="#b9a47c" font={CAIRO} weight={600} />
    </AbsoluteFill>
  );
};

// ---------- scene 5: al-Khwarizmi ----------
const Khwarizmi: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = 22.3;
  const jabr = s(25.95 - base);
  const algo = s(27.35 - base);
  const phone = s(28.5 - base);
  const reveal = interpolate(f, [s(23.2 - base), s(24.1 - base)], [100, 0], { ...clamp, easing: ease });
  const jp = spring({ frame: f - jabr, fps, config: { damping: 10, stiffness: 140 } });
  const phase2 = interpolate(f, [algo - 4, algo + 6], [0, 1], clamp);
  const morph = interpolate(f, [algo + 14, algo + 30], [0, 1], { ...clamp, easing: ease });
  const ph = spring({ frame: f - phone, fps, config: { damping: 14 } });
  const symbols = ['x²', '+', '=', '√', '٣', '÷', 'x', '٧', '∑', '٩'];
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 8, 6), background: `radial-gradient(circle at 50% 40%, #2c2416, ${C.ink} 80%)` }}>
      {symbols.concat(symbols).map((sym, i) => (
        <div key={i} style={{
          position: 'absolute', left: random(`sx${i}`) * 1000, top: ((random(`sy${i}`) * 2000 - f * (1 + random(`sv${i}`) * 2)) % 2000 + 2000) % 2000 - 80,
          fontFamily: AMIRI, fontSize: 50 + random(`ss${i}`) * 70, color: C.gold, opacity: 0.18,
        }}>{sym}</div>
      ))}
      <div style={{ opacity: 1 - phase2 }}>
        <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: AMIRI, fontWeight: 700, fontSize: 150, color: C.paper, direction: 'rtl', clipPath: `inset(0 0 0 ${reveal}%)`, textShadow: '0 6px 24px #000' }}>الخوارزمي</div>
        <Title text="محمد بن موسى · القرن التاسع" at={s(23.8 - base)} y={520} size={46} color={C.gold} font={CAIRO} weight={600} />
        <div style={{
          position: 'absolute', top: 700, left: 0, right: 0, textAlign: 'center', fontFamily: AMIRI, fontWeight: 700,
          fontSize: 300, color: C.goldHi, opacity: f >= jabr ? 1 : 0, transform: `scale(${0.5 + 0.5 * jp})`,
          textShadow: `0 0 40px ${C.gold}, 0 0 120px ${C.gold}88`,
        }}>الجبر</div>
      </div>
      <div style={{ opacity: phase2 }}>
        <div style={{ position: 'absolute', top: 330, left: 0, right: 0, textAlign: 'center', fontFamily: AMIRI, fontSize: 120, color: C.paper }}>
          <span style={{ opacity: 1 - morph, position: 'absolute', left: 0, right: 0, transform: `translateY(${-morph * 40}px)` }}>Al-Khwarizmi</span>
          <span style={{ opacity: morph, position: 'absolute', left: 0, right: 0, color: C.goldHi, transform: `translateY(${(1 - morph) * 40}px)`, textShadow: `0 0 40px ${C.gold}` }}>Algorithm</span>
        </div>
        <Title text="↓" at={algo + 6} y={480} size={80} color={C.gold} />
        <div style={{
          position: 'absolute', left: 540 - 170, top: 640, width: 340, height: 640, borderRadius: 48,
          border: `8px solid ${C.paper}`, background: '#0e0c0a', transform: `translateY(${(1 - ph) * 500}px)`, opacity: ph,
          boxShadow: `0 0 80px ${C.gold}44`, overflow: 'hidden',
        }}>
          {Array.from({ length: 12 }, (_, l) => (
            <div key={l} style={{
              position: 'absolute', left: 30 + (l % 3) * 20, top: 60 + l * 44, height: 12, borderRadius: 6,
              width: interpolate(f, [phone + 8 + l * 2, phone + 16 + l * 2], [0, 120 + random(`l${l}`) * 120], clamp),
              background: l % 4 === 0 ? C.goldHi : '#6f6350',
            }} />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- scene 6: 1258 ----------
const Fall: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = 30.7;
  const slam = s(31.3 - base);
  const destroy = s(34.6 - base);
  const sp = spring({ frame: f - slam, fps, config: { damping: 9, stiffness: 200 } });
  const shakeAmt = interpolate(f - slam, [0, 12], [30, 0], clamp) + interpolate(f - destroy, [0, 18], [26, 0], clamp);
  const sx = (random(`shx${f}`) - 0.5) * shakeAmt, sy = (random(`shy${f}`) - 0.5) * shakeAmt;
  const flicker = 0.75 + 0.25 * Math.sin(f / 2.3) * Math.sin(f / 3.7);
  const fire = interpolate(f, [s(32.9 - base), s(35 - base)], [0, 1], clamp);
  const flash = interpolate(f - slam, [0, 6], [0.7, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 6, 8), background: `linear-gradient(#0a0706, #1d0b06)` }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
        {/* shelves */}
        <svg width={1080} height={1920}>
          {[0, 1, 2].map(sh => {
            const st = destroy + sh * 5;
            const fall = interpolate(f, [st, st + 22], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
            const x0 = 90 + sh * 310;
            return (
              <g key={sh} transform={`rotate(${fall * (sh === 1 ? -75 : 80)} ${x0 + (sh === 1 ? 0 : 280)} 1640)`} opacity={1 - fall * 0.3}>
                <rect x={x0} y={1000} width={280} height={640} fill="#3b2414" stroke="#5a3a20" strokeWidth={8} />
                {[0, 1, 2, 3].map(r => (
                  <g key={r}>
                    <rect x={x0} y={1000 + r * 160 + 150} width={280} height={10} fill="#5a3a20" />
                    {Array.from({ length: 9 }, (_, b) => (
                      <rect key={b} x={x0 + 10 + b * 29} y={1000 + r * 160 + 30 + (b % 3) * 8} width={24} height={120 - (b % 3) * 8}
                        fill={['#7a2f22', '#8a6a30', '#2f4a3a', '#5b3a6a', '#a7823a'][(b + r + sh) % 5]} />
                    ))}
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
        {/* fire glow */}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 100%, ${C.ember}cc, ${C.red}66 35%, transparent 65%)`, opacity: fire * flicker, mixBlendMode: 'screen' }} />
        {/* embers */}
        {Array.from({ length: 70 }, (_, i) => {
          const life = 90 + random(`el${i}`) * 80;
          const t0 = random(`et${i}`) * life;
          const k = ((f + t0) % life) / life;
          return (
            <div key={i} style={{
              position: 'absolute', left: random(`ex${i}`) * 1080 + Math.sin(f / 10 + i) * 30, top: 1950 - k * 1500,
              width: 6 + random(`es${i}`) * 8, height: 6 + random(`es${i}`) * 8, borderRadius: '50%',
              background: i % 3 ? C.ember : '#ffd27a', opacity: fire * (1 - k), boxShadow: `0 0 12px ${C.ember}`,
            }} />
          );
        })}
        <div style={{
          position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: AMIRI, fontWeight: 700,
          fontSize: 300, color: C.red, direction: 'rtl', opacity: f >= slam ? 1 : 0, transform: `scale(${2.2 - 1.2 * sp})`,
          textShadow: `0 0 60px ${C.red}, 0 10px 30px #000`,
        }}>١٢٥٨م</div>
        <Title text="المغول يدخلون بغداد" at={s(33 - base)} y={680} size={78} color={C.paper} font={CAIRO} weight={800} />
        <Title text="كنوز ما تتعوّض" at={s(36.4 - base)} y={800} size={64} color="#d9b9a0" font={CAIRO} weight={600} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
      <AbsoluteFill style={{ background: '#2a0d06', mixBlendMode: 'color', opacity: 0.35 }} />
    </AbsoluteFill>
  );
};

// ---------- scene 7: ideas lived ----------
const Ideas: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const base = 38.1;
  const turn = interpolate(f, [s(39.6 - base), s(40.6 - base)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 10, 6), background: `radial-gradient(circle at 50% 50%, ${turn > 0.5 ? '#2a2112' : '#1a0d08'}, ${C.ink} 80%)` }}>
      {Array.from({ length: 60 }, (_, i) => {
        const k = ((f * (0.6 + random(`iv${i}`)) + random(`iy${i}`) * 1900) % 1900);
        const col = turn > random(`ic${i}`) ? C.goldHi : C.ember;
        return (
          <div key={i} style={{
            position: 'absolute', left: random(`ix${i}`) * 1080 + Math.sin(f / 15 + i) * 20, top: 1920 - k,
            width: 8, height: 8, borderRadius: '50%', background: col, boxShadow: `0 0 ${10 + turn * 20}px ${col}`,
            opacity: 0.4 + 0.6 * random(`io${i}`),
          }} />
        );
      })}
      <Title text="الكتب احترقت…" at={4} y={560} size={120} color="#d9b9a0" />
      <Title text="بس الأفكار عاشت" at={s(39.65 - base)} y={760} size={140} color={C.goldHi} glow />
    </AbsoluteFill>
  );
};

// ---------- scene 8: question ----------
const Outro: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = 41.3;
  const bubble = spring({ frame: f - s(44.8 - base), fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, len, 8, 20), background: `radial-gradient(circle at 50% 40%, #3a2814, ${C.ink} 80%)` }}>
      <Title text="لو بيت الحكمة ما انهدم…" at={s(42.1 - base)} y={420} size={96} color={C.paper} />
      <Title text="وين بنكون اليوم؟" at={s(43.6 - base)} y={600} size={140} color={C.goldHi} glow />
      <div style={{
        position: 'absolute', left: 540 - 330, top: 900, width: 660, padding: '30px 0', borderRadius: 40,
        background: C.paper, color: C.ink, textAlign: 'center', direction: 'rtl', fontFamily: CAIRO, fontWeight: 800, fontSize: 58,
        transform: `scale(${bubble})`, boxShadow: `0 20px 60px #000a`,
      }}>اكتبها في التعليقات 👇</div>
      <Title text="بيت الحكمة · بغداد" at={s(45.5 - base)} y={1740} size={40} color="#9c8560" font={CAIRO} weight={600} />
    </AbsoluteFill>
  );
};

// ---------- captions ----------
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const g = GROUPS.find(gr => t >= gr[0].s - 0.05 && t <= gr[gr.length - 1].e + 0.25);
  if (!g) return null;
  const gi = GROUPS.indexOf(g);
  const pop = interpolate(t - g[0].s, [-0.05, 0.12], [0.9, 1], clamp);
  return (
    <div style={{
      position: 'absolute', bottom: 360, left: 60, right: 60, textAlign: 'center', direction: 'rtl',
      fontFamily: CAIRO, fontWeight: 800, fontSize: 64, lineHeight: 1.35, transform: `scale(${pop})`,
    }} key={gi}>
      {g.map((w, i) => {
        const active = t >= w.s - 0.03;
        return (
          <span key={i} style={{
            color: active ? C.goldHi : '#ffffff', opacity: active ? 1 : 0.55,
            textShadow: '0 4px 14px #000, 0 0 4px #000', marginInline: 10,
          }}>{w.t.replace(/"/g, '')}</span>
        );
      })}
    </div>
  );
};

// ---------- timeline ----------
const SCENES: [number, number, React.FC<{ len: number }>][] = [
  [0, 6.35, River], [6.2, 12.9, Baghdad], [12.75, 17.25, Translation], [17.1, 22.45, Scale],
  [22.3, 30.85, Khwarizmi], [30.7, 38.3, Fall], [38.1, 41.45, Ideas], [41.3, 47.5, Outro],
];
const SFX: [string, number, number][] = [
  ['whoosh-big', 6.0, 0.35], ['sparkle', 11.6, 0.45], ['swoosh-quick', 13.6, 0.35], ['swoosh-quick', 14.25, 0.35],
  ['swoosh-quick', 14.9, 0.35], ['whoosh-big', 15.6, 0.3], ['transition-soft', 17.0, 0.4], ['sparkle', 21.3, 0.4],
  ['transition-soft', 22.2, 0.4], ['swoosh-quick', 25.9, 0.45], ['swoosh-quick', 27.3, 0.35], ['riser-cine', 26.45, 0.3],
  ['impact-cine', 31.3, 0.55], ['impact-cine', 34.6, 0.3], ['transition-soft', 38.0, 0.35], ['sparkle', 39.7, 0.4],
  ['swoosh-quick', 41.4, 0.3],
];

export const HouseOfWisdom: React.FC = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    {SCENES.map(([a, b, Comp], i) => (
      <Sequence key={i} from={s(a)} durationInFrames={s(b) - s(a)}>
        <Comp len={s(b) - s(a)} />
      </Sequence>
    ))}
    <Vignette />
    <AbsoluteFill style={{ background: 'linear-gradient(transparent 68%, #000000b0 80%, transparent 92%)' }} />
    <Captions />
    <Grain />
    <Audio src={staticFile('vo.mp3')} />
    <Audio src={staticFile('drone.mp3')} volume={(f) => interpolate(f, [s(30.5), s(31.3), s(38), s(39)], [0.35, 0.15, 0.15, 0.35], clamp)} />
    {SFX.map(([name, at, vol], i) => (
      <Sequence key={`sfx${i}`} from={s(at)}>
        <Audio src={staticFile(`${name}.mp3`)} volume={vol} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
