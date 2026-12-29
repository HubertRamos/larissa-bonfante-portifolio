import { useEffect, useRef, useState } from "react";

export type ParticleShape = "circle" | "square" | "ring" | "sparkle";

export interface ParticlesProps {
  /** Total number of drifting 3D particles */
  particleCount?: number;
  /** Spatial spread radius of the particle cloud */
  particleSpread?: number;
  /** Drift, twinkle, and rotation speed multiplier */
  speed?: number;
  /** Palette of hex colors randomly assigned to particles */
  particleColors?: string[];
  /** Shift particle field smoothly toward the mouse pointer */
  moveParticlesOnHover?: boolean;
  /** Strength of mouse parallax displacement */
  particleHoverFactor?: number;
  /** Render soft glowing alpha sprites instead of crisp discs */
  alphaParticles?: boolean;
  /** Base point size scaled by perspective depth */
  particleBaseSize?: number;
  /** Variation factor for individual particle sizes (0 = uniform) */
  sizeRandomness?: number;
  /** Distance from camera to the center of the particle cloud */
  cameraDistance?: number;
  /** Disable slow orbital rotation of the particle field */
  disableRotation?: boolean;
  /** Scroll-linked vertical depth drift factor (0 disables) */
  scrollParallax?: number;
  /** Geometric shape of each particle */
  shape?: ParticleShape;
  className?: string;
}

const VERTEX_SHADER = `
attribute vec3 a_position;
attribute vec4 a_random;
attribute vec3 a_color;

uniform float uTime;
uniform float uSpread;
uniform float uBaseSize;
uniform float uSizeRandomness;
uniform float uCameraDistance;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uHoverFactor;
uniform float uScrollOffset;
uniform vec3 uRotation;

varying vec4 vRandom;
varying vec3 vColor;
varying float vDepthAlpha;

mat3 rotateX(float a) {
  float c = cos(a), s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
}

mat3 rotateY(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
}

mat3 rotateZ(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
}

void main() {
  vRandom = a_random;
  vColor = a_color;

  vec3 pos = a_position * uSpread;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  pos.x *= max(1.0, aspect * 0.82);
  pos.z *= 1.25;

  float t = uTime;
  pos.x += sin(t * a_random.z + 6.2831 * a_random.w) * mix(0.15, 1.15, a_random.x);
  pos.y += sin(t * a_random.y + 6.2831 * a_random.x) * mix(0.15, 1.15, a_random.w);
  pos.z += sin(t * a_random.w + 6.2831 * a_random.y) * mix(0.15, 1.15, a_random.z);

  // Seamless scroll-linked vertical parallax (stronger for closer layers)
  float scrollEdgeFade = 1.0;
  if (abs(uScrollOffset) > 0.0001) {
    float wrapSpan = max(uSpread * 3.0, 1.0);
    float halfSpan = wrapSpan * 0.5;
    float layerSpeed = mix(0.65, 1.35, a_random.x);
    float wrappedY = mod(pos.y + uScrollOffset * layerSpeed + halfSpan, wrapSpan) - halfSpan;
    scrollEdgeFade = smoothstep(halfSpan, halfSpan * 0.72, abs(wrappedY));
    pos.y = wrappedY;
  }

  pos = rotateZ(uRotation.z) * rotateY(uRotation.y) * rotateX(uRotation.x) * pos;
  pos.x += -uMouse.x * uHoverFactor;
  pos.y += -uMouse.y * uHoverFactor;

  vec3 viewPos = pos - vec3(0.0, 0.0, uCameraDistance);
  float dist = max(-viewPos.z, 0.5);

  float fovScale = 1.0 / tan(radians(22.0));

  vec2 ndc = (viewPos.xy * fovScale) / dist;
  ndc.x /= max(aspect, 0.001);

  float depthNorm = clamp((dist - uCameraDistance * 0.45) / (uCameraDistance * 1.45), 0.0, 1.0);
  float clipZ = depthNorm * 2.0 - 1.0;

  gl_Position = vec4(ndc, clipZ, 1.0);

  float sizeFactor = 1.0 + uSizeRandomness * (a_random.x - 0.5);
  float pointSize = (uBaseSize * sizeFactor) / dist;
  gl_PointSize = clamp(pointSize, 1.2, 64.0);

  vDepthAlpha = clamp(1.15 - depthNorm * 0.72, 0.18, 1.0) * scrollEdgeFade;
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform float uTime;
uniform float uAlphaParticles;
uniform int uShape;

varying vec4 vRandom;
varying vec3 vColor;
varying float vDepthAlpha;

void main() {
  vec2 uv = gl_PointCoord.xy;
  vec2 p = uv - 0.5;
  float d = length(p);

  float twinkle = 0.72 + 0.28 * sin(uTime * (0.9 + vRandom.y * 1.4) + vRandom.w * 20.0);
  float shapeMask = 0.0;

  if (uShape == 1) {
    // square
    float m = max(abs(p.x), abs(p.y));
    shapeMask = uAlphaParticles > 0.5
      ? smoothstep(0.5, 0.12, m)
      : smoothstep(0.46, 0.42, m);
  } else if (uShape == 2) {
    // ring
    shapeMask = smoothstep(0.5, 0.42, d) * smoothstep(0.22, 0.30, d);
  } else if (uShape == 3) {
    // sparkle (4-point star)
    float crossX = smoothstep(0.11, 0.0, abs(p.x)) * smoothstep(0.5, 0.0, abs(p.y));
    float crossY = smoothstep(0.11, 0.0, abs(p.y)) * smoothstep(0.5, 0.0, abs(p.x));
    float core = smoothstep(0.32, 0.0, d);
    shapeMask = clamp(core + (crossX + crossY) * 0.85, 0.0, 1.0);
  } else {
    // circle (soft glow when alphaParticles is enabled)
    shapeMask = uAlphaParticles > 0.5
      ? smoothstep(0.5, 0.0, d) * (0.55 + 0.45 * smoothstep(0.28, 0.0, d))
      : smoothstep(0.5, 0.42, d);
  }

  if (shapeMask < 0.01) discard;

  vec3 tint = vColor + 0.12 * sin(uv.yxx + uTime * 0.35 + vRandom.y * 6.2831);
  float alpha = shapeMask * vDepthAlpha * twinkle * (uAlphaParticles > 0.5 ? 0.78 : 0.92);

  gl_FragColor = vec4(tint * alpha, alpha);
}
`;

const SHAPE_MAP: Record<ParticleShape, number> = {
  circle: 0,
  square: 1,
  ring: 2,
  sparkle: 3,
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return [1, 1, 1];
  }
  return [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ];
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * React Bits Particles background implemented with lightweight native WebGL
 * (zero extra dependencies) for easy testing and swapping.
 */
export function Particles({
  particleCount = 190,
  particleSpread = 10,
  speed = 0.14,
  particleColors = ["#FFFFFF", "#D4D4D4", "#A3A3A3"],
  moveParticlesOnHover = true,
  particleHoverFactor = 1.1,
  alphaParticles = true,
  particleBaseSize = 95,
  sizeRandomness = 1,
  cameraDistance = 18,
  disableRotation = false,
  scrollParallax = 0,
  shape = "circle",
  className = "",
}: ParticlesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const smoothMouseRef = useRef({ x: 0, y: 0 });
  const scrollTargetRef = useRef(0);
  const smoothScrollRef = useRef(0);
  const [supported, setSupported] = useState(true);

  const propsRef = useRef({
    particleSpread,
    speed,
    moveParticlesOnHover,
    particleHoverFactor,
    alphaParticles,
    particleBaseSize,
    sizeRandomness,
    cameraDistance,
    disableRotation,
    scrollParallax,
    shape,
  });
  propsRef.current = {
    particleSpread,
    speed,
    moveParticlesOnHover,
    particleHoverFactor,
    alphaParticles,
    particleBaseSize,
    sizeRandomness,
    cameraDistance,
    disableRotation,
    scrollParallax,
    shape,
  };

  const colorsKey = particleColors.join("|");

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const gl =
      canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      }) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (!gl) {
      setSupported(false);
      return undefined;
    }

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      setSupported(false);
      return undefined;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setSupported(false);
      return undefined;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setSupported(false);
      return undefined;
    }

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const count = Math.max(10, Math.min(800, Math.round(particleCount)));
    const palette =
      particleColors.length > 0 ? particleColors : ["#FFFFFF"];

    const positions = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 4);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      let len = 0;
      do {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
        z = Math.random() * 2 - 1;
        len = x * x + y * y + z * z;
      } while (len > 1 || len === 0);

      const r = Math.cbrt(Math.random());
      positions[i * 3] = x * r;
      positions[i * 3 + 1] = y * r;
      positions[i * 3 + 2] = z * r;

      randoms[i * 4] = Math.random();
      randoms[i * 4 + 1] = Math.random();
      randoms[i * 4 + 2] = Math.random();
      randoms[i * 4 + 3] = Math.random();

      const col = hexToRgb(palette[Math.floor(Math.random() * palette.length)]);
      colors[i * 3] = col[0];
      colors[i * 3 + 1] = col[1];
      colors[i * 3 + 2] = col[2];
    }

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);

    const rndBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, rndBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, randoms, gl.STATIC_DRAW);
    const rndLoc = gl.getAttribLocation(program, "a_random");
    gl.enableVertexAttribArray(rndLoc);
    gl.vertexAttribPointer(rndLoc, 4, gl.FLOAT, false, 0, 0);

    const colBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    const colLoc = gl.getAttribLocation(program, "a_color");
    gl.enableVertexAttribArray(colLoc);
    gl.vertexAttribPointer(colLoc, 3, gl.FLOAT, false, 0, 0);

    const uniforms = {
      uTime: gl.getUniformLocation(program, "uTime"),
      uSpread: gl.getUniformLocation(program, "uSpread"),
      uBaseSize: gl.getUniformLocation(program, "uBaseSize"),
      uSizeRandomness: gl.getUniformLocation(program, "uSizeRandomness"),
      uCameraDistance: gl.getUniformLocation(program, "uCameraDistance"),
      uResolution: gl.getUniformLocation(program, "uResolution"),
      uMouse: gl.getUniformLocation(program, "uMouse"),
      uHoverFactor: gl.getUniformLocation(program, "uHoverFactor"),
      uScrollOffset: gl.getUniformLocation(program, "uScrollOffset"),
      uRotation: gl.getUniformLocation(program, "uRotation"),
      uAlphaParticles: gl.getUniformLocation(program, "uAlphaParticles"),
      uShape: gl.getUniformLocation(program, "uShape"),
    };

    let width = 1;
    let height = 1;
    let dpr = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let elapsed = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const p = propsRef.current;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) * 0.001));
      lastTime = now;

      if (!reducedMotion) {
        elapsed += dt * p.speed * 3.0;
      }

      const ease = 0.06;
      smoothMouseRef.current.x +=
        (mouseRef.current.x - smoothMouseRef.current.x) * ease;
      smoothMouseRef.current.y +=
        (mouseRef.current.y - smoothMouseRef.current.y) * ease;

      const scrollEase = 1 - Math.exp(-dt * 9);
      smoothScrollRef.current +=
        (scrollTargetRef.current - smoothScrollRef.current) * scrollEase;

      const scrollUnits =
        reducedMotion || p.scrollParallax <= 0
          ? 0
          : smoothScrollRef.current * 0.012 * p.scrollParallax;
      const scrollTilt =
        reducedMotion || p.scrollParallax <= 0 ? 0 : scrollUnits * 0.015;

      const rotX =
        p.disableRotation || reducedMotion
          ? 0
          : Math.sin(elapsed * 0.2) * 0.1 + scrollTilt * 0.5;
      const rotY =
        p.disableRotation || reducedMotion
          ? 0
          : Math.cos(elapsed * 0.5) * 0.15;
      const rotZ =
        p.disableRotation || reducedMotion
          ? 0
          : elapsed * 0.12 + scrollTilt * 0.35;

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniforms.uTime, elapsed);
      gl.uniform1f(uniforms.uSpread, p.particleSpread);
      gl.uniform1f(uniforms.uBaseSize, p.particleBaseSize * dpr);
      gl.uniform1f(uniforms.uSizeRandomness, p.sizeRandomness);
      gl.uniform1f(uniforms.uCameraDistance, p.cameraDistance);
      gl.uniform2f(uniforms.uResolution, width, height);
      gl.uniform2f(
        uniforms.uMouse,
        p.moveParticlesOnHover && !reducedMotion ? smoothMouseRef.current.x : 0,
        p.moveParticlesOnHover && !reducedMotion ? smoothMouseRef.current.y : 0
      );
      gl.uniform1f(uniforms.uHoverFactor, p.particleHoverFactor);
      gl.uniform1f(uniforms.uScrollOffset, scrollUnits);
      gl.uniform3f(uniforms.uRotation, rotX, rotY, rotZ);
      gl.uniform1f(uniforms.uAlphaParticles, p.alphaParticles ? 1 : 0);
      gl.uniform1i(uniforms.uShape, SHAPE_MAP[p.shape] ?? 0);

      gl.drawArrays(gl.POINTS, 0, count);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!propsRef.current.moveParticlesOnHover) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      mouseRef.current.x = Math.max(-1, Math.min(1, nx));
      mouseRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    const handleScroll = () => {
      scrollTargetRef.current = window.scrollY || 0;
    };

    scrollTargetRef.current = window.scrollY || 0;
    smoothScrollRef.current = scrollTargetRef.current;

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });

    let rafId = 0;
    let isVisible = true;

    const loop = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      drawFrame(now);
      rafId = requestAnimationFrame(loop);
    };

    if (reducedMotion) {
      drawFrame(lastTime);
    } else {
      rafId = requestAnimationFrame(loop);
    }

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && !reducedMotion && !rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(loop);
        }
      },
      { threshold: 0 }
    );
    io.observe(container);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("scroll", handleScroll);
      io.disconnect();
      ro.disconnect();
      gl.deleteBuffer(posBuffer);
      gl.deleteBuffer(rndBuffer);
      gl.deleteBuffer(colBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, [particleCount, colorsKey]);

  if (!supported) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none relative h-full w-full overflow-hidden ${className}`.trim()}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export default Particles;
