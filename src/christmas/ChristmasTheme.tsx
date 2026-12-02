import { useId, type CSSProperties } from "react";
import { christmasThemeActive } from "./config";
import "./christmas-theme.css";

/*
 * Decoración de la Christmas Edition 2026.
 * Todo es puramente visual: cada pieza devuelve null fuera de temporada,
 * no recibe eventos (pointer-events: none) y no ocupa lugar en el layout.
 */

type Point = [number, number];

/** Pseudoaleatorio determinístico para que el dibujo sea igual en cada render. */
const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const bezier = (p0: Point, p1: Point, p2: Point, t: number): Point => {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
};

const tangent = (p0: Point, p1: Point, p2: Point, t: number): Point => {
  const x = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const y = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  const length = Math.hypot(x, y) || 1;
  return [x / length, y / length];
};

/** Agujas a ambos lados de una rama curva, inclinadas hacia la punta. */
const needles = (
  p0: Point,
  p1: Point,
  p2: Point,
  count: number,
  baseLength: number,
  seed: number
) => {
  let d = "";
  for (let i = 0; i < count; i++) {
    const t = 0.03 + (i / (count - 1)) * 0.95;
    const [x, y] = bezier(p0, p1, p2, t);
    const [tx, ty] = tangent(p0, p1, p2, t);
    const length = baseLength * (1 - t * 0.5) * (0.78 + 0.44 * rand(seed + i));
    for (const side of [1, -1]) {
      const angle = side * (0.7 + 0.35 * rand(seed + i * 7 + side));
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dx = (tx * cos - ty * sin) * length;
      const dy = (tx * sin + ty * cos) * length;
      d += `M${x.toFixed(1)} ${y.toFixed(1)}l${dx.toFixed(1)} ${dy.toFixed(1)}`;
    }
  }
  return d;
};

type Twig = { from: Point; ctrl: Point; to: Point; count: number; length: number };

const BRANCH_TWIGS: Twig[] = [
  { from: [0, 18], ctrl: [120, 18], to: [300, 70], count: 62, length: 27 },
  { from: [70, 26], ctrl: [120, 60], to: [150, 104], count: 24, length: 19 },
  { from: [170, 42], ctrl: [215, 34], to: [250, 20], count: 18, length: 17 },
  { from: [30, 20], ctrl: [60, 4], to: [96, -4], count: 16, length: 16 },
];

const BRANCH_LAYERS = BRANCH_TWIGS.map((twig, index) => ({
  stem: `M${twig.from.join(" ")}Q${twig.ctrl.join(" ")} ${twig.to.join(" ")}`,
  back: needles(twig.from, twig.ctrl, twig.to, twig.count, twig.length, index * 101 + 1),
  front: needles(
    twig.from,
    twig.ctrl,
    twig.to,
    Math.round(twig.count * 0.7),
    twig.length * 0.72,
    index * 101 + 53
  ),
}));

/** Rama de pino con nieve, luces cálidas y dos adornos. Dibujada hacia la derecha. */
function PineBranch({ className, lights = true }: { className?: string; lights?: boolean }) {
  const id = useId().replace(/:/g, "");

  return (
    <svg
      viewBox="-10 -14 330 140"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}-gold`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#fff3c9" />
          <stop offset="0.45" stopColor="#d9b25c" />
          <stop offset="1" stopColor="#8a6624" />
        </radialGradient>
        <radialGradient id={`${id}-lime`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#f6ffd0" />
          <stop offset="0.5" stopColor="#c9e85a" />
          <stop offset="1" stopColor="#5f7a1c" />
        </radialGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#ffe6a8" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffc861" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb648" stopOpacity="0" />
        </radialGradient>
      </defs>

      {BRANCH_LAYERS.map((layer, index) => (
        <path
          key={`stem-${index}`}
          d={layer.stem}
          fill="none"
          stroke="#3b2a1c"
          strokeWidth={index === 0 ? 3.2 : 2}
          strokeLinecap="round"
        />
      ))}
      {BRANCH_LAYERS.map((layer, index) => (
        <path
          key={`back-${index}`}
          d={layer.back}
          stroke="#163626"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ))}
      {BRANCH_LAYERS.map((layer, index) => (
        <path
          key={`front-${index}`}
          d={layer.front}
          stroke="#2f6a47"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ))}

      {/* Nieve apoyada sobre la rama */}
      <g fill="#fbfaf6" opacity="0.92">
        <ellipse cx="44" cy="10" rx="20" ry="4.2" />
        <ellipse cx="112" cy="13" rx="24" ry="4.6" />
        <ellipse cx="184" cy="26" rx="20" ry="4" transform="rotate(14 184 26)" />
        <ellipse cx="236" cy="16" rx="11" ry="3" transform="rotate(-18 236 16)" />
        <ellipse cx="258" cy="50" rx="13" ry="3.2" transform="rotate(26 258 50)" />
      </g>

      {/* Adornos colgantes */}
      <g>
        <line x1="128" y1="34" x2="128" y2="70" stroke="#b8975a" strokeWidth="0.9" />
        <circle cx="128" cy="78" r="9" fill={`url(#${id}-gold)`} />
        <rect x="125" y="67.5" width="6" height="3.5" rx="1" fill="#8a6624" />
        <line x1="214" y1="44" x2="214" y2="66" stroke="#b8975a" strokeWidth="0.9" />
        <circle cx="214" cy="72" r="6.5" fill={`url(#${id}-lime)`} />
        <rect x="211.6" y="64" width="4.8" height="3" rx="1" fill="#5f7a1c" />
      </g>

      {lights && (
        <g>
          {(
            [
              [60, 24],
              [96, 30],
              [150, 40],
              [196, 50],
              [244, 58],
              [282, 66],
              [140, 88],
            ] as Point[]
          ).map(([cx, cy], index) => (
            <g key={index} className="christmas-twinkle" style={{ animationDelay: `${index * 0.45}s` }}>
              <circle cx={cx} cy={cy} r="9" fill={`url(#${id}-glow)`} />
              <circle cx={cx} cy={cy} r="2.2" fill="#fff2cc" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

type GiftVariant = "forest" | "wine" | "cream";

const GIFT_COLORS: Record<GiftVariant, { box: string; shade: string; ribbon: string }> = {
  forest: { box: "#1f4a35", shade: "#173a29", ribbon: "#d6b25e" },
  wine: { box: "#7d1f2a", shade: "#651822", ribbon: "#e2c47a" },
  cream: { box: "#f4efe3", shade: "#e2dac7", ribbon: "#b9d64f" },
};

function Gift({ variant, className }: { variant: GiftVariant; className?: string }) {
  const colors = GIFT_COLORS[variant];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <rect x="10" y="40" width="80" height="58" rx="3" fill={colors.box} />
      <rect x="10" y="40" width="80" height="58" rx="3" fill="url(#christmas-gift-sheen)" />
      <rect x="54" y="40" width="36" height="58" fill={colors.shade} opacity="0.55" />
      <rect x="5" y="30" width="90" height="16" rx="3" fill={colors.box} />
      <rect x="5" y="41" width="90" height="5" fill="#000" opacity="0.12" />
      <rect x="44" y="30" width="12" height="68" fill={colors.ribbon} />
      <path
        d="M50 30 C 34 12, 18 18, 26 28 C 30 33, 42 32, 50 30 Z M50 30 C 66 12, 82 18, 74 28 C 70 33, 58 32, 50 30 Z"
        fill={colors.ribbon}
      />
      <circle cx="50" cy="30" r="5" fill={colors.ribbon} />
      <path d="M50 31 l-9 16 M50 31 l9 16" stroke={colors.ribbon} strokeWidth="4" strokeLinecap="round" />
      <rect x="5" y="28" width="90" height="4" rx="2" fill="#fff" opacity="0.6" />
    </svg>
  );
}

/** Gradiente compartido por los regalos (un solo <defs> en la página). */
function GiftDefs() {
  return (
    <svg width="0" height="0" className="christmas-defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="christmas-gift-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.15" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const GARLAND_SWAGS = 6;
const BULBS_PER_SWAG = 6;
const GARLAND_BULBS = Array.from({ length: GARLAND_SWAGS * BULBS_PER_SWAG }, (_, index) => {
  const swag = Math.floor(index / BULBS_PER_SWAG);
  const step = (index % BULBS_PER_SWAG) + 0.5;
  const u = step / BULBS_PER_SWAG;
  return {
    left: ((swag + u) / GARLAND_SWAGS) * 100,
    // Altura sobre la curva del cable (0 arriba, 1 en el punto más bajo).
    drop: 4 * u * (1 - u),
    delay: rand(index + 7) * 3,
  };
});

const GARLAND_PATH = Array.from({ length: GARLAND_SWAGS }, (_, swag) => {
  const start = (swag / GARLAND_SWAGS) * 100;
  const end = ((swag + 1) / GARLAND_SWAGS) * 100;
  const mid = (start + end) / 2;
  return `${swag === 0 ? `M${start} 0` : ""}Q${mid} 2 ${end} 0`;
}).join("");

/** Guirnalda de luces cálidas, entre el menú y el hero. */
function Garland({ className }: { className?: string }) {
  return (
    <div className={`christmas-garland ${className ?? ""}`} aria-hidden="true">
      <svg viewBox="0 0 100 1" preserveAspectRatio="none" className="christmas-garland-wire">
        <path d={GARLAND_PATH} fill="none" stroke="#24563c" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      {GARLAND_BULBS.map((bulb, index) => (
        <span
          key={index}
          className="christmas-bulb"
          style={{
            left: `${bulb.left}%`,
            top: `calc(var(--christmas-garland-sag) * ${bulb.drop.toFixed(3)})`,
            animationDelay: `${bulb.delay.toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Decoración alrededor de la tarjeta del hero. Va como primer hijo del <section>. */
export function ChristmasHeroDecor() {
  if (!christmasThemeActive) return null;

  return (
    <>
      <GiftDefs />
      {/* Capa trasera: queda detrás de la tarjeta del hero */}
      <div className="christmas-hero-back" aria-hidden="true">
        <div className="christmas-hero-snowbank" />
      </div>
      {/* Capa delantera: solo ocupa los márgenes y las esquinas vacías de la tarjeta */}
      <div className="christmas-hero-front" aria-hidden="true">
        <div className="christmas-hero-frame">
          <Garland />
          <PineBranch className="christmas-hero-branch christmas-hero-branch-left" />
          <PineBranch className="christmas-hero-branch christmas-hero-branch-right" />
        </div>
      </div>
    </>
  );
}

/**
 * Regalos en las esquinas inferiores de la tarjeta del hero. Va justo después
 * de la tarjeta: es un ancla de altura cero, así que no mueve nada del layout.
 */
export function ChristmasHeroGifts() {
  if (!christmasThemeActive) return null;

  return (
    <div className="christmas-hero-gifts" aria-hidden="true">
      <div className="christmas-gifts christmas-gifts-left">
        <Gift variant="wine" className="christmas-gift christmas-gift-lg" />
        <Gift variant="forest" className="christmas-gift christmas-gift-sm" />
      </div>
      <div className="christmas-gifts christmas-gifts-right">
        <Gift variant="cream" className="christmas-gift christmas-gift-sm" />
        <Gift variant="forest" className="christmas-gift christmas-gift-lg" />
      </div>
    </div>
  );
}

/** Luz ambiental cálida dentro de la tarjeta del hero, por debajo del texto. */
export function ChristmasHeroGlow() {
  if (!christmasThemeActive) return null;
  return <div className="christmas-hero-glow" aria-hidden="true" />;
}

/** Gorro navideño sobre el logo. El contenedor del logo tiene que ser `relative`. */
export function ChristmasHat() {
  if (!christmasThemeActive) return null;

  return (
    <svg viewBox="0 0 44 36" className="christmas-hat" aria-hidden="true" focusable="false">
      <path d="M6 27 C 8 14, 18 4, 30 5 C 36 6, 40 12, 39 20 C 35 15, 30 13, 27 15 C 30 19, 32 23, 33 27 Z" fill="#a3212c" />
      <path d="M27 15 C 30 19, 32 23, 33 27 L 26 27 C 26 22, 25 18, 27 15 Z" fill="#7d1820" />
      <circle cx="39" cy="21" r="4.2" fill="#f8f5ee" />
      <rect x="3" y="24.5" width="33" height="8" rx="4" fill="#f8f5ee" />
      <rect x="3" y="29" width="33" height="3.5" rx="1.75" fill="#e4ddd0" />
    </svg>
  );
}

/** Etiqueta navideña para las tarjetas del catálogo. */
export function ChristmasCardTag({ raised = false }: { raised?: boolean }) {
  if (!christmasThemeActive) return null;

  return (
    <>
      <span className="christmas-card-ribbon" aria-hidden="true" />
      <span className={`christmas-card-tag ${raised ? "christmas-card-tag-raised" : ""}`} aria-hidden="true">
        <svg viewBox="0 0 12 14" className="christmas-card-tag-icon" focusable="false">
          <path d="M6 0.6 l0.9 1.8 2 .3 -1.45 1.4 .35 2 -1.8 -.95 -1.8 .95 .35 -2 L3.1 2.7l2-.3Z" fill="#e2c47a" />
          <path d="M6 4.2 L10.4 12.2 H1.6 Z" fill="#b9d64f" />
          <rect x="5.2" y="12" width="1.6" height="1.8" fill="#e2c47a" />
        </svg>
        Navidad Verdun
      </span>
    </>
  );
}

const SNOWFLAKES = Array.from({ length: 28 }, (_, index) => ({
  left: rand(index + 1) * 100,
  size: 2 + rand(index + 31) * 3.5,
  opacity: 0.35 + rand(index + 61) * 0.4,
  duration: 16 + rand(index + 91) * 14,
  delay: -rand(index + 121) * 30,
  drift: (rand(index + 151) - 0.5) * 80,
}));

/**
 * Nieve suave y marco invernal en los costados de pantallas anchas.
 * Se monta una sola vez, al final de la app.
 */
export function ChristmasAmbience() {
  if (!christmasThemeActive) return null;

  return (
    <>
      <div className="christmas-side christmas-side-left" aria-hidden="true">
        <PineBranch className="christmas-side-branch" lights />
        <div className="christmas-side-lights" />
      </div>
      <div className="christmas-side christmas-side-right" aria-hidden="true">
        <PineBranch className="christmas-side-branch" lights />
        <div className="christmas-side-lights" />
      </div>

      <div className="christmas-snow" aria-hidden="true">
        {SNOWFLAKES.map((flake, index) => (
          <span
            key={index}
            className="christmas-flake"
            style={
              {
                left: `${flake.left}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                animationDuration: `${flake.duration}s`,
                animationDelay: `${flake.delay}s`,
                "--christmas-drift": `${flake.drift}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
}
