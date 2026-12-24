import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SpringOptions } from "motion/react";
import { motion, useMotionValue, useSpring } from "motion/react";

export interface TiltedCardProps {
  imageSrc?: string;
  altText?: string;
  captionText?: string;
  containerHeight?: string;
  containerWidth?: string;
  imageHeight?: string;
  imageWidth?: string;
  scaleOnHover?: number;
  rotateAmplitude?: number;
  showMobileWarning?: boolean;
  showTooltip?: boolean;
  overlayContent?: ReactNode;
  displayOverlayContent?: boolean;
  showGlare?: boolean;
  children?: ReactNode;
  className?: string;
}

const springValues: SpringOptions = {
  damping: 30,
  stiffness: 100,
  mass: 2,
};

/**
 * React Bits TiltedCard (adapted cleanly for monochrome editorial portfolio):
 * - Smooth spring-physics 3D tilt tracking mouse position
 * - Elevated overlayContent popping forward in 3D space (translateZ)
 * - Subtle monochrome glare sheen and cursor-following tooltip caption
 * - Supports both imageSrc and custom children (e.g. architectural SVG frame)
 * - Respects prefers-reduced-motion and stays flat on touch devices
 */
export function TiltedCard({
  imageSrc,
  altText = "Imagem do projeto",
  captionText = "",
  containerHeight = "100%",
  containerWidth = "100%",
  imageHeight = "100%",
  imageWidth = "100%",
  scaleOnHover = 1.07,
  rotateAmplitude = 14,
  showMobileWarning = false,
  showTooltip = true,
  overlayContent = null,
  displayOverlayContent = false,
  showGlare = true,
  children,
  className = "",
}: TiltedCardProps) {
  const ref = useRef<HTMLElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useMotionValue(0), springValues);
  const rotateY = useSpring(useMotionValue(0), springValues);
  const scale = useSpring(1, springValues);
  const opacity = useSpring(0);
  const rotateFigcaption = useSpring(0, {
    stiffness: 350,
    damping: 30,
    mass: 1,
  });

  const [lastY, setLastY] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!ref.current || reducedMotion || e.pointerType === "touch") return;

    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left - rect.width / 2;
    const offsetY = e.clientY - rect.top - rect.height / 2;

    const rotationX = (offsetY / (rect.height / 2)) * -rotateAmplitude;
    const rotationY = (offsetX / (rect.width / 2)) * rotateAmplitude;

    rotateX.set(rotationX);
    rotateY.set(rotationY);

    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);

    const velocityY = offsetY - lastY;
    rotateFigcaption.set(-velocityY * 0.6);
    setLastY(offsetY);

    if (showGlare) {
      const gx = ((e.clientX - rect.left) / rect.width) * 100;
      const gy = ((e.clientY - rect.top) / rect.height) * 100;
      setGlarePos({ x: gx, y: gy, opacity: 1 });
    }
  }

  function handlePointerEnter(e: React.PointerEvent<HTMLElement>) {
    if (reducedMotion || e.pointerType === "touch") return;
    scale.set(scaleOnHover);
    opacity.set(1);
  }

  function handlePointerLeave() {
    opacity.set(0);
    scale.set(1);
    rotateX.set(0);
    rotateY.set(0);
    rotateFigcaption.set(0);
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  }

  return (
    <figure
      ref={ref}
      className={`relative m-0 flex flex-col items-center justify-center [perspective:800px] ${className}`}
      style={{
        height: containerHeight,
        width: containerWidth,
      }}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {showMobileWarning && (
        <div className="absolute top-4 block text-center text-sm sm:hidden">
          Este efeito é melhor visualizado no desktop.
        </div>
      )}

      <motion.div
        className="relative [transform-style:preserve-3d]"
        style={{
          width: imageWidth,
          height: imageHeight,
          rotateX,
          rotateY,
          scale,
        }}
      >
        {/* Base photographic / architectural card surface */}
        <div
          className="relative h-full w-full overflow-hidden border border-white/22 bg-[#0D0D0D] shadow-[0_20px_46px_rgba(0,0,0,0.78)] transition-[border-color,box-shadow] duration-300 group-hover:border-white/55 group-hover:shadow-[0_30px_68px_rgba(0,0,0,0.9)]"
          style={{
            transform: "translateZ(0)",
          }}
        >
          {children ? (
            children
          ) : imageSrc ? (
            <img
              src={imageSrc}
              alt={altText}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover grayscale contrast-[1.06] will-change-transform"
            />
          ) : null}

          {/* Subtle dynamic monochrome glare sheen tracking cursor */}
          {showGlare && !reducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: glarePos.opacity * 0.14,
                background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.18) 30%, transparent 65%)`,
              }}
            />
          )}
        </div>

        {/* Elevated floating overlay content popping forward in 3D space (translateZ) */}
        {displayOverlayContent && overlayContent && (
          <motion.div
            data-testid="tilted-card-overlay"
            className="pointer-events-none absolute inset-0 z-[2] will-change-transform"
            style={{
              transform: "translateZ(34px)",
            }}
          >
            {overlayContent}
          </motion.div>
        )}
      </motion.div>

      {/* Cursor-following floating tooltip caption */}
      {showTooltip && captionText && !reducedMotion && (
        <motion.figcaption
          className="pointer-events-none absolute top-0 left-0 z-[3] hidden border border-white/18 bg-[#FAFAFA] px-2.5 py-1 text-[10px] font-medium tracking-[0.06em] whitespace-nowrap text-[#050505] uppercase shadow-[0_8px_22px_rgba(0,0,0,0.55)] sm:block"
          style={{
            x,
            y,
            opacity,
            rotate: rotateFigcaption,
            translateX: "12px",
            translateY: "-28px",
          }}
        >
          {captionText}
        </motion.figcaption>
      )}
    </figure>
  );
}

export default TiltedCard;
