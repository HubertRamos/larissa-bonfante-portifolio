import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Fingerprint } from "lucide-react";

export interface ReflectiveCardProps {
  /** Portrait or background image URL displayed beneath the reflective glass/metal finish */
  imageSrc?: string;
  imageAlt?: string;
  /** Primary display name on the card */
  name?: string;
  /** Secondary subtitle/role below the name */
  role?: string;
  /** Top-left frosted badge label */
  badge?: string;
  /** Optional top-right label (e.g. edition or location) */
  metaLabel?: string;
  /** Optional custom overlay content replacing default identity layout */
  children?: ReactNode;
  /** Strength of the mirror/specular sheen (0 = matte, 1 = full mirror) */
  metalness?: number;
  /** Intensity of the brushed grain overlay (0 to 1) */
  roughness?: number;
  /** Maximum 3D tilt angle in degrees */
  tiltAmplitude?: number;
  /** Render the portrait in monochrome high-contrast style */
  grayscale?: boolean;
  /** Extra classes applied to the outer perspective wrapper */
  className?: string;
}

/**
 * React Bits ReflectiveCard adapted for the monochrome editorial portfolio:
 * - Interactive 3D tilt following cursor position with smooth return spring
 * - Dynamic metallic sheen & specular glare shifting with tilt angle
 * - Procedural SVG brushed-grain texture & chamfered bevel rim
 * - Displays a real portrait image cleanly underneath the glass finish
 * - Respects prefers-reduced-motion and stays flat on touch devices
 */
export function ReflectiveCard({
  imageSrc,
  imageAlt = "Retrato",
  name,
  role,
  badge,
  metaLabel,
  children,
  metalness = 0.85,
  roughness = 0.25,
  tiltAmplitude = 11,
  grayscale = true,
  className = "",
}: ReflectiveCardProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const targetRef = useRef({ rx: 0, ry: 0, mx: 50, my: 50, hover: 0 });
  const currentRef = useRef({ rx: 0, ry: 0, mx: 50, my: 50, hover: 0 });
  const mobileClockRef = useRef({ elapsed: 0, lastTime: 0, inViewport: false });
  const [imageError, setImageError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [canHoverFine, setCanHoverFine] = useState(() =>
    typeof window === "undefined"
      ? true
      : window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );

  const noiseId = `reflective-grain-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clampedMetal = Math.max(0, Math.min(1, metalness));
  const clampedRough = Math.max(0, Math.min(1, roughness));
  const showImage = Boolean(imageSrc?.trim()) && !imageError;

  useEffect(() => {
    setImageError(false);
  }, [imageSrc]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const syncReduced = () => setReducedMotion(mq.matches);
    const syncPointer = () => setCanHoverFine(pointerMq.matches);
    syncReduced();
    syncPointer();
    mq.addEventListener("change", syncReduced);
    pointerMq.addEventListener("change", syncPointer);
    return () => {
      mq.removeEventListener("change", syncReduced);
      pointerMq.removeEventListener("change", syncPointer);
    };
  }, []);

  const applyTransform = (
    el: HTMLDivElement,
    sweepPos = -40,
    sweepAlpha = 0
  ) => {
    const { rx, ry, mx, my, hover } = currentRef.current;
    const scale = 1 + hover * 0.018;
    const angle = 115 + (mx - 50) * 0.9;
    const shadowX = (-ry * 0.5).toFixed(2);
    const shadowY = (rx * 0.5 + 3 * hover).toFixed(2);
    el.style.setProperty("--rc-rx", `${rx.toFixed(3)}deg`);
    el.style.setProperty("--rc-ry", `${ry.toFixed(3)}deg`);
    el.style.setProperty("--rc-scale", `${scale.toFixed(4)}`);
    el.style.setProperty("--rc-mx", `${mx.toFixed(2)}%`);
    el.style.setProperty("--rc-my", `${my.toFixed(2)}%`);
    el.style.setProperty("--rc-angle", `${angle.toFixed(1)}deg`);
    el.style.setProperty("--rc-hover", hover.toFixed(3));
    el.style.setProperty("--rc-sx", `${shadowX}px`);
    el.style.setProperty("--rc-sy", `${shadowY}px`);
    el.style.setProperty("--rc-sweep-pos", `${sweepPos.toFixed(1)}%`);
    el.style.setProperty("--rc-sweep-alpha", `${sweepAlpha.toFixed(3)}`);
  };

  // Desktop cursor spring loop (exact existing behavior)
  const startLoop = () => {
    if (frameRef.current !== null) return;

    const tick = () => {
      const el = cardRef.current;
      if (!el) {
        frameRef.current = null;
        return;
      }

      const ease = 0.14;
      const cur = currentRef.current;
      const tgt = targetRef.current;

      cur.rx += (tgt.rx - cur.rx) * ease;
      cur.ry += (tgt.ry - cur.ry) * ease;
      cur.mx += (tgt.mx - cur.mx) * ease;
      cur.my += (tgt.my - cur.my) * ease;
      cur.hover += (tgt.hover - cur.hover) * ease;

      applyTransform(el);

      const settled =
        Math.abs(tgt.rx - cur.rx) < 0.02 &&
        Math.abs(tgt.ry - cur.ry) < 0.02 &&
        Math.abs(tgt.mx - cur.mx) < 0.08 &&
        Math.abs(tgt.my - cur.my) < 0.08 &&
        Math.abs(tgt.hover - cur.hover) < 0.005;

      if (settled) {
        cur.rx = tgt.rx;
        cur.ry = tgt.ry;
        cur.mx = tgt.mx;
        cur.my = tgt.my;
        cur.hover = tgt.hover;
        applyTransform(el);
        frameRef.current = null;
        return;
      }

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
  };

  // Mobile/touch autonomous subtle 3D tilt (±2°–3°) + occasional slow diagonal sheen sweep
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const card = cardRef.current;
    if (!wrapper || !card) return undefined;

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    if (reducedMotion || canHoverFine) {
      currentRef.current = { rx: 0, ry: 0, mx: 50, my: 50, hover: 0 };
      targetRef.current = { rx: 0, ry: 0, mx: 50, my: 50, hover: 0 };
      applyTransform(card, -40, 0);
      return undefined;
    }

    const mobileAmp = Math.min(2.8, Math.max(2.0, tiltAmplitude * 0.26));
    const sweepPeriod = 7.6;
    const sweepDuration = 2.6;
    const clock = mobileClockRef.current;

    const easeInOutCubic = (u: number) =>
      u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

    const stopMobile = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };

    const tickMobile = (now: number) => {
      const el = cardRef.current;
      if (!el || !clock.inViewport || document.hidden) {
        frameRef.current = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - clock.lastTime) * 0.001));
      clock.lastTime = now;
      clock.elapsed += dt;

      const t = clock.elapsed;
      const sx = Math.sin(t * 0.42) * 0.64 + Math.sin(t * 0.19 + 1.1) * 0.36;
      const sy = Math.sin(t * 0.31 + 0.6) * 0.6 + Math.cos(t * 0.17 + 2.3) * 0.4;

      const tgt = targetRef.current;
      tgt.rx = sy * mobileAmp;
      tgt.ry = sx * mobileAmp;
      tgt.mx = 50 + sx * 18;
      tgt.my = 50 - sy * 16;
      tgt.hover = 0.48;

      const ease = 0.06;
      const cur = currentRef.current;
      cur.rx += (tgt.rx - cur.rx) * ease;
      cur.ry += (tgt.ry - cur.ry) * ease;
      cur.mx += (tgt.mx - cur.mx) * ease;
      cur.my += (tgt.my - cur.my) * ease;
      cur.hover += (tgt.hover - cur.hover) * ease;

      // Occasional slow metallic diagonal sweep (starts gently ~1.2s after entering view)
      const cyclePos = (t + 1.4) % sweepPeriod;
      let sweepPos = -40;
      let sweepAlpha = 0;
      if (cyclePos >= 2.6 && cyclePos <= 2.6 + sweepDuration) {
        const rawU = (cyclePos - 2.6) / sweepDuration;
        const easedU = easeInOutCubic(rawU);
        sweepPos = -35 + easedU * 170;
        sweepAlpha = Math.sin(rawU * Math.PI);
      }

      applyTransform(el, sweepPos, sweepAlpha);
      frameRef.current = requestAnimationFrame(tickMobile);
    };

    const startMobile = () => {
      if (frameRef.current !== null || !clock.inViewport || document.hidden) return;
      clock.lastTime = performance.now();
      frameRef.current = requestAnimationFrame(tickMobile);
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        clock.inViewport = entry.isIntersecting;
        if (clock.inViewport) {
          startMobile();
        } else {
          stopMobile();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(wrapper);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopMobile();
      } else if (clock.inViewport) {
        startMobile();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopMobile();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [canHoverFine, reducedMotion, tiltAmplitude]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !canHoverFine || e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    targetRef.current = {
      rx: (0.5 - py) * 2 * tiltAmplitude,
      ry: (px - 0.5) * 2 * tiltAmplitude,
      mx: px * 100,
      my: py * 100,
      hover: 1,
    };
    startLoop();
  };

  const handlePointerLeave = () => {
    if (!canHoverFine) return;
    targetRef.current = { rx: 0, ry: 0, mx: 50, my: 50, hover: 0 };
    startLoop();
  };

  const popLayerStyle = (zPx: number) =>
    reducedMotion
      ? undefined
      : {
          transform: `translateZ(calc(var(--rc-hover, 0) * ${zPx}px))`,
        };

  return (
    <div
      ref={wrapperRef}
      className={`relative [perspective:1100px] ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Tilting 3D stage (no overflow-hidden here so children retain true 3D depth) */}
      <div
        ref={cardRef}
        className="group relative flex h-full w-full flex-col justify-between rounded-[20px] will-change-transform [transform-style:preserve-3d] [transform:rotateX(var(--rc-rx,0deg))_rotateY(var(--rc-ry,0deg))_scale(var(--rc-scale,1))]"
      >
        {/* Clipped flat glass/metal card surface at Z = 0 */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px] border border-white/18 bg-[#0C0C0C] shadow-[0_28px_72px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(255,255,255,0.08)]"
          style={{ transform: "translateZ(0px)" }}
        >
          {/* Base portrait photo or dark metallic fallback surface */}
          {showImage ? (
            <img
              src={imageSrc}
              alt={imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className={`absolute inset-0 h-full w-full select-none object-cover object-center ${
                grayscale ? "grayscale contrast-[1.08] brightness-[0.96]" : ""
              }`}
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.16),transparent_48%),linear-gradient(145deg,#1d1d1f_0%,#0b0b0c_55%,#161618_100%)]"
            />
          )}

          {/* Cross-browser SVG brushed-metal grain overlay */}
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full mix-blend-overlay"
            style={{ opacity: 0.08 + clampedRough * 0.24 }}
          >
            <defs>
              <filter id={noiseId} x="0%" y="0%" width="100%" height="100%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.9 0.08"
                  numOctaves="2"
                  stitchTiles="stitch"
                />
                <feColorMatrix type="saturate" values="0" />
              </filter>
            </defs>
            <rect width="100%" height="100%" filter={`url(#${noiseId})`} />
          </svg>

          {/* Dynamic metallic diagonal reflection band (preserved verbatim on desktop) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: canHoverFine ? clampedMetal * 0.52 : clampedMetal * 0.34,
              background:
                "linear-gradient(var(--rc-angle, 115deg), transparent 18%, rgba(255,255,255,0.06) 34%, rgba(255,255,255,0.28) 47%, rgba(255,255,255,0.04) 58%, transparent 74%)",
              mixBlendMode: "screen",
            }}
          />

          {/* Occasional slow metallic light sweep on touch/mobile devices */}
          {!reducedMotion && !canHoverFine && (
            <div
              aria-hidden="true"
              className="absolute inset-0 will-change-[opacity,transform]"
              style={{
                opacity: `calc(var(--rc-sweep-alpha, 0) * ${0.62 * clampedMetal})`,
                background:
                  "linear-gradient(var(--rc-angle, 118deg), transparent 0%, rgba(255,255,255,0.06) 36%, rgba(255,255,255,0.34) 50%, rgba(255,255,255,0.06) 64%, transparent 100%)",
                backgroundSize: "100% 100%",
                transform: "translate3d(calc(var(--rc-sweep-pos, -40%) - 50%), 0, 0) scaleX(1.35)",
                mixBlendMode: "screen",
              }}
            />
          )}

          {/* Cursor-tracking specular glare spotlight (restrained and synchronized on mobile) */}
          {!reducedMotion && (
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                opacity: canHoverFine
                  ? `calc(0.18 + var(--rc-hover, 0) * ${0.42 * clampedMetal})`
                  : `calc(0.14 + var(--rc-sweep-alpha, 0) * ${0.14 * clampedMetal})`,
                background:
                  "radial-gradient(circle at var(--rc-mx, 50%) var(--rc-my, 50%), rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.14) 24%, transparent 56%)",
                mixBlendMode: "soft-light",
              }}
            />
          )}

          {/* Soft edge vignette for legibility of card typography */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#050505]/55 via-transparent to-[#050505]/84"
          />

          {/* Machined inner bevel rim */}
          <div
            aria-hidden="true"
            className="absolute inset-[1px] rounded-[19px] border border-white/10"
          />
        </div>

        {/* Floating 3D overlay layer sitting above the card surface */}
        {children ? (
          <div
            className="relative z-10 flex h-full w-full flex-col justify-between p-5 will-change-transform sm:p-6 [transform-style:preserve-3d]"
            style={popLayerStyle(22)}
          >
            {children}
          </div>
        ) : (
          <div className="relative z-10 flex h-full w-full flex-col justify-between p-5 sm:p-6 [transform-style:preserve-3d]">
            <div className="flex items-center justify-between gap-3 [transform-style:preserve-3d]">
              {badge ? (
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#050505]/55 px-3 py-1.5 text-[10px] font-medium tracking-[0.16em] text-[#FAFAFA] uppercase backdrop-blur-md will-change-transform"
                  style={{
                    ...popLayerStyle(22),
                    boxShadow:
                      "var(--rc-sx, 0px) var(--rc-sy, 4px) 16px rgba(0, 0, 0, 0.45)",
                  }}
                >
                  <Fingerprint
                    className="h-3.5 w-3.5 text-white/90"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  {badge}
                </span>
              ) : (
                <span />
              )}

              {metaLabel && (
                <span
                  className="rounded-full border border-white/20 bg-[#050505]/50 px-3 py-1 text-[10px] tracking-[0.12em] text-[#E5E5E5] uppercase backdrop-blur-md will-change-transform"
                  style={{
                    ...popLayerStyle(20),
                    boxShadow:
                      "var(--rc-sx, 0px) var(--rc-sy, 4px) 14px rgba(0, 0, 0, 0.42)",
                  }}
                >
                  {metaLabel}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1 [transform-style:preserve-3d]">
              <div
                aria-hidden="true"
                className="mb-3 h-px w-full bg-white/18 will-change-transform"
                style={popLayerStyle(10)}
              />
              {name && (
                <p
                  className="font-display text-[clamp(1.6rem,2.4vw,2.15rem)] leading-[1.08] font-normal tracking-[-0.01em] text-[#FAFAFA] will-change-transform"
                  style={{
                    ...popLayerStyle(26),
                    filter:
                      "drop-shadow(var(--rc-sx, 0px) var(--rc-sy, 3px) 10px rgba(0, 0, 0, 0.62))",
                  }}
                >
                  {name}
                </p>
              )}
              {role && (
                <p
                  className="text-[11px] font-medium tracking-[0.14em] text-white/80 uppercase will-change-transform"
                  style={{
                    ...popLayerStyle(16),
                    filter:
                      "drop-shadow(var(--rc-sx, 0px) var(--rc-sy, 2px) 8px rgba(0, 0, 0, 0.55))",
                  }}
                >
                  {role}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReflectiveCard;
