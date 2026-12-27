import { useEffect, useMemo, useRef, useState } from "react";

export type DriftTileMotif =
  | "arch"
  | "horizon"
  | "circle"
  | "slats"
  | "grid"
  | "prism"
  | "monolith"
  | "frame"
  | "wave"
  | "crosshair";

export interface DriftWallItem {
  id: string;
  src?: string;
  alt?: string;
  motif?: DriftTileMotif;
  label?: string;
  objectPosition?: string;
}

export interface DriftWallProps {
  items?: DriftWallItem[];
  columns?: number;
  tileWidth?: number;
  tileHeight?: number;
  gap?: number;
  radius?: number;
  tilt?: number;
  turn?: number;
  roll?: number;
  perspective?: number;
  depth?: number;
  speed?: number;
  direction?: "up" | "down";
  variance?: number;
  parallax?: number;
  grayscale?: boolean;
  dim?: number;
  fade?: boolean;
  overlayColor?: string;
  randomize?: boolean;
  className?: string;
}

export const DEFAULT_DRIFT_ITEMS: DriftWallItem[] = [
  { id: "dw-01", motif: "arch", label: "01" },
  { id: "dw-02", motif: "horizon", label: "02" },
  { id: "dw-03", motif: "circle", label: "03" },
  { id: "dw-04", motif: "slats", label: "04" },
  { id: "dw-05", motif: "monolith", label: "05" },
  { id: "dw-06", motif: "grid", label: "06" },
  { id: "dw-07", motif: "prism", label: "07" },
  { id: "dw-08", motif: "wave", label: "08" },
  { id: "dw-09", motif: "frame", label: "09" },
  { id: "dw-10", motif: "crosshair", label: "10" },
  { id: "dw-11", motif: "circle", label: "11" },
  { id: "dw-12", motif: "slats", label: "12" },
  { id: "dw-13", motif: "arch", label: "13" },
  { id: "dw-14", motif: "monolith", label: "14" },
  { id: "dw-15", motif: "horizon", label: "15" },
];

function MonochromeMotifTile({ motif = "frame" }: { motif?: DriftTileMotif }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#1B1B1B] via-[#111111] to-[#0A0A0A]">
      {motif === "arch" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <rect x="0" y="0" width="220" height="140" fill="rgba(255,255,255,0.05)" />
          <path d="M52 140V68a58 58 0 0 1 116 0v72" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
          <path d="M74 140V76a36 36 0 0 1 72 0v64" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" />
          <line x1="0" y1="118" x2="220" y2="118" stroke="rgba(255,255,255,0.16)" strokeWidth="0.7" />
        </svg>
      )}

      {motif === "horizon" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <rect x="0" y="0" width="220" height="74" fill="rgba(255,255,255,0.12)" />
          <rect x="0" y="74" width="220" height="66" fill="rgba(255,255,255,0.02)" />
          <circle cx="144" cy="54" r="24" fill="rgba(255,255,255,0.22)" />
          <line x1="0" y1="74" x2="220" y2="74" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
          <line x1="24" y1="90" x2="196" y2="90" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
          <line x1="48" y1="104" x2="172" y2="104" stroke="rgba(255,255,255,0.08)" strokeWidth="0.7" />
        </svg>
      )}

      {motif === "circle" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <circle cx="110" cy="70" r="52" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.32)" strokeWidth="1" />
          <circle cx="110" cy="70" r="34" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <circle cx="110" cy="70" r="14" fill="rgba(255,255,255,0.26)" />
          <line x1="0" y1="70" x2="220" y2="70" stroke="rgba(255,255,255,0.12)" strokeWidth="0.6" />
        </svg>
      )}

      {motif === "slats" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <rect
              key={i}
              x={16 + i * 22}
              y={14}
              width={10}
              height={112}
              fill={`rgba(255,255,255,${(0.05 + (i % 4) * 0.055).toFixed(3)})`}
            />
          ))}
        </svg>
      )}

      {motif === "monolith" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <rect x="28" y="20" width="58" height="120" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
          <rect x="98" y="42" width="44" height="98" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
          <rect x="154" y="64" width="38" height="76" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
        </svg>
      )}

      {motif === "grid" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((c) =>
            [0, 1, 2].map((r) => (
              <rect
                key={`${c}-${r}`}
                x={20 + c * 38}
                y={18 + r * 36}
                width="28"
                height="26"
                fill={(c + r) % 2 === 0 ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.03)"}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="0.7"
              />
            ))
          )}
        </svg>
      )}

      {motif === "prism" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <polygon points="110,16 184,124 36,124" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          <polygon points="110,16 148,124 110,124" fill="rgba(255,255,255,0.14)" />
          <line x1="20" y1="88" x2="200" y2="56" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
        </svg>
      )}

      {motif === "wave" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M0 ${42 + i * 16} Q55 ${22 + i * 14}, 110 ${42 + i * 16} T220 ${42 + i * 16}`}
              stroke={`rgba(255,255,255,${(0.32 - i * 0.05).toFixed(2)})`}
              strokeWidth="1"
            />
          ))}
        </svg>
      )}

      {motif === "frame" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <rect x="20" y="18" width="180" height="104" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
          <rect x="44" y="34" width="132" height="72" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
          <rect x="74" y="50" width="72" height="40" fill="rgba(255,255,255,0.06)" />
        </svg>
      )}

      {motif === "crosshair" && (
        <svg viewBox="0 0 220 140" className="h-full w-full" fill="none" aria-hidden="true">
          <line x1="110" y1="12" x2="110" y2="128" stroke="rgba(255,255,255,0.24)" strokeWidth="0.8" />
          <line x1="18" y1="70" x2="202" y2="70" stroke="rgba(255,255,255,0.24)" strokeWidth="0.8" />
          <circle cx="110" cy="70" r="38" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" strokeDasharray="3 4" />
          <rect x="92" y="52" width="36" height="36" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.34)" strokeWidth="0.9" />
        </svg>
      )}
    </div>
  );
}

function shuffleArray<T>(source: T[]): T[] {
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function DriftTile({
  item,
  width,
  height,
  radius,
  grayscale,
}: {
  item: DriftWallItem;
  width: number;
  height: number;
  radius: number;
  grayscale: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(item.src?.trim()) && !imgError;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: `${radius}px`,
      }}
      className="relative shrink-0 overflow-hidden border border-white/12 bg-[#0F0F0F]"
    >
      {showImage ? (
        <img
          src={item.src}
          alt={item.alt ?? ""}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setImgError(true)}
          style={
            item.objectPosition
              ? { objectPosition: item.objectPosition }
              : undefined
          }
          className={`h-full w-full object-cover ${grayscale ? "grayscale contrast-[1.08]" : ""}`}
        />
      ) : null}

      {/* Subtle architectural glaze for depth */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/[0.04]" />
    </div>
  );
}

export function DriftWall({
  items = [],
  columns = 6,
  tileWidth = 250,
  tileHeight = 166,
  gap = 20,
  radius = 12,
  tilt = 14,
  turn = -16,
  roll = -7,
  perspective = 1100,
  depth = 120,
  speed = 38,
  direction = "up",
  variance = 0.28,
  parallax = 5,
  grayscale = true,
  dim = 0.62,
  fade = true,
  overlayColor = "#050505",
  randomize = true,
  className = "",
}: DriftWallProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);

  // Build randomized column tracks using only real images (avoiding adjacent repeats)
  const columnTracks = useMemo(() => {
    const validItems = items.filter((item) => Boolean(item.src?.trim()));
    if (validItems.length === 0) return [];

    const perColumn = 7;
    const totalSlots = columns * perColumn;
    const deck: DriftWallItem[] = [];

    if (randomize) {
      while (deck.length < totalSlots) {
        const batch = shuffleArray(validItems);
        // Prevent same photo back-to-back across batch boundary when multiple photos exist
        if (
          validItems.length > 1 &&
          deck.length > 0 &&
          batch[0].src === deck[deck.length - 1].src
        ) {
          const swapIdx = batch.findIndex(
            (candidate) => candidate.src !== deck[deck.length - 1].src
          );
          if (swapIdx > 0) {
            [batch[0], batch[swapIdx]] = [batch[swapIdx], batch[0]];
          }
        }
        deck.push(...batch);
      }
    }

    return Array.from({ length: columns }, (_, colIdx) => {
      const colItems: DriftWallItem[] = [];
      for (let i = 0; i < perColumn; i++) {
        const sourceItem = randomize
          ? deck[colIdx * perColumn + i]
          : validItems[(colIdx * 3 + i * 2) % validItems.length];
        colItems.push({
          ...sourceItem,
          id: `${sourceItem.id}-c${colIdx}-r${i}`,
        });
      }

      const colDirection =
        colIdx % 2 === 0
          ? direction
          : direction === "up"
            ? "down"
            : "up";

      // Subtle random speed variance per column
      const factor = randomize
        ? 1 + (Math.random() * 2 - 1) * variance
        : 1 + ((colIdx % 3) - 1) * variance;
      const durationSec = Math.max(16, Math.round(speed * factor * 10) / 10);
      const delaySec = randomize
        ? -(Math.random() * durationSec).toFixed(2)
        : -((colIdx * 7.3) % durationSec).toFixed(2);

      return {
        colIdx,
        items: [
          ...colItems.map((item) => ({ ...item, id: `${item.id}-a` })),
          ...colItems.map((item) => ({ ...item, id: `${item.id}-b` })),
        ],
        direction: colDirection,
        durationSec,
        delaySec,
      };
    });
  }, [items, columns, direction, speed, variance, randomize]);

  // Desktop: smooth compositor-only pointer parallax (preserved verbatim).
  // Mobile/touch: slow, organic autonomous 3D sway paused when offscreen.
  useEffect(() => {
    const root = rootRef.current;
    const plane = planeRef.current;
    if (!root || !plane || parallax <= 0 || typeof window === "undefined") return;

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopPointerMq = window.matchMedia("(hover: hover) and (pointer: fine)");

    let rafId = 0;
    let active = false;
    let inViewport = true;
    let elapsed = 0;
    let lastTime = performance.now();

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    let pointerBound = false;
    let io: IntersectionObserver | null = null;

    const writeTransform = (xDeg: number, yDeg: number) => {
      plane.style.transform = `translate3d(-50%, -50%, ${-depth}px) rotateX(${
        tilt + yDeg
      }deg) rotateY(${turn + xDeg}deg) rotateZ(${roll}deg)`;
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      active = false;
    };

    // Desktop mouse parallax (identical math, easing, and angles)
    const updateDesktopTransform = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      writeTransform(currentX, currentY);

      if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
        rafId = window.requestAnimationFrame(updateDesktopTransform);
      } else {
        active = false;
        rafId = 0;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = (event.clientY / window.innerHeight) * 2 - 1;
      targetX = nx * parallax;
      targetY = -ny * (parallax * 0.7);
      if (!active) {
        active = true;
        rafId = window.requestAnimationFrame(updateDesktopTransform);
      }
    };

    // Mobile/touch organic autonomous 3D sway (~±1.5° to ±2°)
    const ampX = Math.min(2.0, Math.max(1.5, parallax * 0.45));
    const ampY = Math.min(1.8, Math.max(1.4, parallax * 0.38));

    const updateMobileTransform = (now: number) => {
      if (!inViewport || document.hidden || reducedMq.matches || desktopPointerMq.matches) {
        active = false;
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      elapsed += dt;

      const ox = Math.sin(elapsed * 0.31) * 0.65 + Math.sin(elapsed * 0.13 + 1.4) * 0.35;
      const oy = Math.sin(elapsed * 0.23 + 0.7) * 0.62 + Math.cos(elapsed * 0.11 + 2.1) * 0.38;

      targetX = ox * ampX;
      targetY = oy * ampY;
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      writeTransform(currentX, currentY);

      rafId = window.requestAnimationFrame(updateMobileTransform);
    };

    const startMobileLoop = () => {
      if (active || !inViewport || document.hidden || reducedMq.matches || desktopPointerMq.matches) {
        return;
      }
      active = true;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(updateMobileTransform);
    };

    const cleanupDesktop = () => {
      if (pointerBound) {
        window.removeEventListener("pointermove", onPointerMove);
        pointerBound = false;
      }
    };

    const cleanupMobile = () => {
      if (io) {
        io.disconnect();
        io = null;
      }
    };

    const configureMode = () => {
      stopLoop();
      cleanupDesktop();
      cleanupMobile();

      if (reducedMq.matches) {
        targetX = 0;
        targetY = 0;
        currentX = 0;
        currentY = 0;
        writeTransform(0, 0);
        return;
      }

      if (desktopPointerMq.matches) {
        targetX = 0;
        targetY = 0;
        currentX = 0;
        currentY = 0;
        writeTransform(0, 0);
        pointerBound = true;
        window.addEventListener("pointermove", onPointerMove, { passive: true });
      } else {
        io = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            inViewport = entry.isIntersecting;
            if (inViewport) {
              startMobileLoop();
            } else {
              stopLoop();
            }
          },
          { threshold: 0 }
        );
        io.observe(root);
      }
    };

    const onVisibilityChange = () => {
      if (desktopPointerMq.matches || reducedMq.matches) return;
      if (document.hidden) {
        stopLoop();
      } else if (inViewport) {
        startMobileLoop();
      }
    };

    configureMode();
    reducedMq.addEventListener("change", configureMode);
    desktopPointerMq.addEventListener("change", configureMode);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopLoop();
      cleanupDesktop();
      cleanupMobile();
      reducedMq.removeEventListener("change", configureMode);
      desktopPointerMq.removeEventListener("change", configureMode);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [tilt, turn, roll, depth, parallax]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid="drift-wall"
      style={{ perspective: `${perspective}px` }}
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* 3D tilted endless wall */}
      <div
        ref={planeRef}
        style={{
          gap: `${gap}px`,
          opacity: dim,
          transform: `translate3d(-50%, -50%, ${-depth}px) rotateX(${tilt}deg) rotateY(${turn}deg) rotateZ(${roll}deg)`,
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
        className="absolute top-1/2 left-1/2 flex items-start"
      >
        {columnTracks.map((col) => (
          <div
            key={col.colIdx}
            style={{
              gap: `${gap}px`,
              animationName:
                col.direction === "up" ? "driftWallUp" : "driftWallDown",
              animationDuration: `${col.durationSec}s`,
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              animationDelay: `${col.delaySec}s`,
              willChange: "transform",
            }}
            className="drift-wall-track flex flex-col"
          >
            {col.items.map((tile) => (
              <DriftTile
                key={tile.id}
                item={tile}
                width={tileWidth}
                height={tileHeight}
                radius={radius}
                grayscale={grayscale}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Edge fade dissolve into background color */}
      {fade && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-44 md:h-52"
            style={{
              background: `linear-gradient(to bottom, ${overlayColor} 0%, transparent 100%)`,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-44 md:h-52"
            style={{
              background: `linear-gradient(to top, ${overlayColor} 0%, transparent 100%)`,
            }}
          />
          <div
            className="absolute inset-y-0 left-0 w-36 md:w-64"
            style={{
              background: `linear-gradient(to right, ${overlayColor} 0%, transparent 100%)`,
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-24 md:w-48"
            style={{
              background: `linear-gradient(to left, ${overlayColor} 0%, transparent 100%)`,
            }}
          />
        </>
      )}
    </div>
  );
}
