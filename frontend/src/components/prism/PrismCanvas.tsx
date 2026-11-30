import React, { useEffect, useRef } from "react";
import {
  SPECTRUM_DIMENSIONS,
  type BountyRecord,
  type BountyStatus,
  type SpectrumDimensionMeta,
} from "../../config/prismflow";
import { glassHarpAudio } from "../../utils/glassHarpAudio";
import {
  buildCutCrystalPrism,
  crossVec3,
  dotVec3,
  normalizeVec3,
  rotateVec3,
  subVec3,
  type Vec3,
} from "./prismGeometry";

export interface PrismCommand {
  type: "PULSE" | "RESET" | "ZOOM_IN" | "ZOOM_OUT";
  seq: number;
}

export interface PrismPulseSignal {
  status: BountyStatus;
  seq: number;
}

export interface PrismDemoState {
  active: boolean;
  step: number; // 0..3
}

export interface HoveredBeamInfo {
  dimension: SpectrumDimensionMeta;
  score: number;
  x: number;
  y: number;
}

export interface PrismCanvasProps {
  bounty: BountyRecord | null;
  auditing: boolean;
  auditStage: number; // 0..5
  selectedDimKey: SpectrumDimensionMeta["key"] | null;
  galleryMode: boolean;
  autoRotate: boolean;
  demoState: PrismDemoState | null;
  command: PrismCommand | null;
  pulseSignal: PrismPulseSignal | null;
  onSelectDimension: (key: SpectrumDimensionMeta["key"] | null) => void;
  onHoverBeam: (info: HoveredBeamInfo | null) => void;
}

interface CausticSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

interface OpticalWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
  width: number;
}

interface GoldFlowParticle {
  beamIdx: number;
  t: number;
  speed: number;
  size: number;
  alpha: number;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  warm: boolean;
}

interface ProjectedVertex {
  x: number;
  y: number;
  z: number;
  world: Vec3;
}

const PRISM_MODEL = buildCutCrystalPrism();
const BEAM_SAMPLES = 36;

function createAmbientMotes(count: number): AmbientMote[] {
  const list: AmbientMote[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -0.00008 - Math.random() * 0.00016,
      alpha: 0.16 + Math.random() * 0.34,
      warm: Math.random() > 0.35,
    });
  }
  return list;
}

function getDimensionScore(
  bounty: BountyRecord | null,
  key: SpectrumDimensionMeta["key"],
  demoState: PrismDemoState | null
): number {
  if (demoState?.active) {
    if (demoState.step === 0) return 0;
    if (demoState.step === 1) {
      const vals: Record<SpectrumDimensionMeta["key"], number> = {
        dim_spec: 92,
        dim_code: 88,
        dim_security: 95,
        dim_docs: 86,
        dim_consensus: 91,
      };
      return vals[key];
    }
    if (demoState.step === 2) {
      return key === "dim_security" ? 6 : 48;
    }
    const finalVals: Record<SpectrumDimensionMeta["key"], number> = {
      dim_spec: 96,
      dim_code: 94,
      dim_security: 99,
      dim_docs: 92,
      dim_consensus: 97,
    };
    return finalVals[key];
  }
  if (!bounty) return 0;
  return bounty[key] ?? 0;
}

export const PrismCanvas: React.FC<PrismCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef<PrismCanvasProps>(props);
  propsRef.current = props;

  const stateRef = useRef({
    width: 1280,
    height: 720,
    centerXRatio: 0.34,
    rotY: 0.48,
    rotX: 0.18,
    rotZ: -0.11,
    velY: 0,
    velX: 0,
    zoom: 1,
    targetZoom: 1,
    dragging: false,
    dragDistance: 0,
    lastPtrX: 0,
    lastPtrY: 0,
    mouseX: -9999,
    mouseY: -9999,
    incidentYRatio: 0.5,
    hoveredBeamIdx: -1,
    beamPaths: Array.from({ length: 5 }, () => [] as Array<{ x: number; y: number }>),
    waves: [] as OpticalWave[],
    sparks: [] as CausticSpark[],
    goldParticles: [] as GoldFlowParticle[],
    motes: createAmbientMotes(34),
    lastCommandSeq: 0,
    lastPulseSeq: 0,
  });

  const spawnOpticalBurst = (
    cx: number,
    cy: number,
    mode: "gold" | "crimson" | "rainbow"
  ) => {
    const st = stateRef.current;
    const primaryColor =
      mode === "gold"
        ? "#EAB308"
        : mode === "crimson"
          ? "#E11D48"
          : "#F59E0B";

    st.waves.push(
      {
        x: cx,
        y: cy,
        r: 22,
        maxR: Math.max(st.width, st.height) * 0.44,
        alpha: 0.85,
        color: primaryColor,
        width: 2.6,
      },
      {
        x: cx,
        y: cy,
        r: 12,
        maxR: Math.max(st.width, st.height) * 0.28,
        alpha: 0.9,
        color: "#FFFFFF",
        width: 1.6,
      }
    );

    const sparkCount = mode === "gold" ? 42 : 28;
    for (let i = 0; i < sparkCount; i++) {
      const ang = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 2.2 + Math.random() * 5.2;
      const dimColor =
        mode === "gold"
          ? i % 3 === 0
            ? "#FFF6D1"
            : "#F4C44E"
          : mode === "crimson"
            ? i % 2 === 0
              ? "#FB7185"
              : "#E11D48"
            : SPECTRUM_DIMENSIONS[i % SPECTRUM_DIMENSIONS.length].hex;

      st.sparks.push({
        x: cx + Math.cos(ang) * 18,
        y: cy + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.8 + Math.random() * 3.2,
        alpha: 0.95,
        color: dimColor,
        life: 0,
        maxLife: 45 + Math.random() * 40,
      });
    }

    if (mode === "gold") {
      for (let i = 0; i < 36; i++) {
        st.goldParticles.push({
          beamIdx: i % 5,
          t: Math.random() * 0.15,
          speed: 0.008 + Math.random() * 0.011,
          size: 2.2 + Math.random() * 2.8,
          alpha: 0.95,
        });
      }
    }
  };

  // Handle toolbar commands (Pulse, Reset, Zoom)
  useEffect(() => {
    const cmd = props.command;
    if (!cmd || cmd.seq === stateRef.current.lastCommandSeq) return;
    stateRef.current.lastCommandSeq = cmd.seq;

    const st = stateRef.current;
    if (cmd.type === "ZOOM_IN") {
      st.targetZoom = Math.min(1.24, st.targetZoom + 0.11);
    } else if (cmd.type === "ZOOM_OUT") {
      st.targetZoom = Math.max(0.8, st.targetZoom - 0.11);
    } else if (cmd.type === "RESET") {
      st.targetZoom = 1;
      st.rotY = 0.48;
      st.rotX = 0.18;
      st.velX = 0;
      st.velY = 0;
    } else if (cmd.type === "PULSE") {
      const cx = st.width * st.centerXRatio;
      const cy = st.height * 0.51;
      glassHarpAudio.playOpticalPulse();
      spawnOpticalBurst(cx, cy, "rainbow");
    }
  }, [props.command]);

  // Handle on-chain finality or demo wax-seal burst
  useEffect(() => {
    const sig = props.pulseSignal;
    if (!sig || sig.seq === stateRef.current.lastPulseSeq) return;
    stateRef.current.lastPulseSeq = sig.seq;

    const st = stateRef.current;
    const cx = st.width * st.centerXRatio;
    const cy = st.height * 0.51;
    const burstMode =
      sig.status === "RELEASED"
        ? "gold"
        : sig.status === "REJECTED"
          ? "crimson"
          : "rainbow";
    spawnOpticalBurst(cx, cy, burstMode);
    glassHarpAudio.playVerdictSeal(sig.status);
  }, [props.pulseSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      stateRef.current.width = w;
      stateRef.current.height = h;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const tick = (nowMs: number) => {
      const time = nowMs * 0.001;
      const st = stateRef.current;
      const p = propsRef.current;
      const { width: w, height: h } = st;

      const targetCenterRatio = p.galleryMode ? 0.48 : 0.34;
      st.centerXRatio += (targetCenterRatio - st.centerXRatio) * 0.07;
      st.zoom += (st.targetZoom - st.zoom) * 0.09;

      const isInjectionDanger =
        (p.demoState?.active && p.demoState.step === 2) ||
        (!p.demoState?.active && Boolean(p.bounty?.injection_detected));
      const isReleased =
        (p.demoState?.active && p.demoState.step === 3) ||
        (!p.demoState?.active && p.bounty?.status === "RELEASED");
      const isAuditingNow =
        p.auditing || (Boolean(p.demoState?.active) && p.demoState?.step === 1);

      // Gentle cursor-responsive incident beam height
      const targetIncidentY =
        st.mouseX > 0 && st.mouseX < w * 0.65
          ? Math.max(0.32, Math.min(0.68, st.mouseY / h))
          : 0.5 + Math.sin(time * 0.55) * 0.025;
      st.incidentYRatio += (targetIncidentY - st.incidentYRatio) * 0.06;

      if (!st.dragging) {
        const spin = isAuditingNow
          ? 0.012
          : p.autoRotate
            ? 0.0032
            : 0;
        st.rotY += st.velY + spin;
        st.rotX = Math.max(-0.75, Math.min(0.75, st.rotX + st.velX));
        st.velY *= 0.93;
        st.velX *= 0.92;
      }

      ctx.clearRect(0, 0, w, h);

      // Subtle vibration during prompt-injection interception alert
      const jitterX = isInjectionDanger ? Math.sin(time * 38) * 1.4 : 0;
      const jitterY = isInjectionDanger ? Math.cos(time * 44) * 1.2 : 0;

      const cx = w * st.centerXRatio + jitterX;
      const cy = h * 0.51 + Math.sin(time * 1.25) * 6 + jitterY;
      const prismScale = Math.min(w * 0.165, h * 0.255) * st.zoom;

      // 1. Subtle architectural dust motes & gallery wall prismatic caustics
      st.motes.forEach((m) => {
        m.x = (m.x + m.vx + 1) % 1;
        m.y = (m.y + m.vy + 1) % 1;
        const mx = m.x * w;
        const my = m.y * h;
        ctx.save();
        ctx.globalAlpha = m.alpha * (0.7 + 0.3 * Math.sin(time * 1.6 + m.x * 12));
        ctx.fillStyle = m.warm ? "#FFF8E7" : "#FFFFFF";
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Soft ambient prismatic caustic streaks projected on the limestone gallery wall
      const causticSeeds = [
        { ox: 0.16, oy: -0.26, ang: -0.68, len: 115, col: "rgba(255, 244, 214, 0.34)" },
        { ox: 0.24, oy: 0.28, ang: 0.52, len: 140, col: "rgba(186, 230, 253, 0.28)" },
        { ox: 0.08, oy: 0.33, ang: -0.45, len: 95, col: "rgba(251, 207, 232, 0.26)" },
      ];
      causticSeeds.forEach((cs, idx) => {
        const sx = cx + cs.ox * w + Math.sin(time * 0.5 + idx) * 14;
        const sy = cy + cs.oy * h + Math.cos(time * 0.45 + idx) * 10;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(cs.ang + st.rotY * 0.12);
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, cs.len * 0.55);
        cg.addColorStop(0, cs.col);
        cg.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = cg;
        ctx.scale(1.6, 0.36);
        ctx.beginPath();
        ctx.arc(0, 0, cs.len * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 2. Incident Pure White Deliverable Beam entering from the left gallery edge
      const entryX = cx - prismScale * 0.52;
      const entryY = cy - prismScale * 0.06 + (st.incidentYRatio - 0.5) * prismScale * 0.55;
      const srcY = h * st.incidentYRatio;

      ctx.save();
      // Wide soft luminous beam aura
      const whiteAura = ctx.createLinearGradient(0, srcY, entryX, entryY);
      whiteAura.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      whiteAura.addColorStop(0.6, "rgba(255, 253, 248, 0.65)");
      whiteAura.addColorStop(1, "rgba(255, 255, 255, 0.96)");
      ctx.strokeStyle = whiteAura;
      ctx.lineWidth = isAuditingNow ? 18 : 13;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-20, srcY);
      ctx.lineTo(entryX, entryY);
      ctx.stroke();

      // Razor crisp pure-white core
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = isAuditingNow ? 4.4 : 3.2;
      ctx.beginPath();
      ctx.moveTo(-20, srcY);
      ctx.lineTo(entryX, entryY);
      ctx.stroke();

      // Traveling deliverable packet pulses along incoming white beam
      for (let k = 0; k < 3; k++) {
        const prog = (time * (isAuditingNow ? 0.95 : 0.42) + k * 0.33) % 1;
        const px = -20 + (entryX + 20) * prog;
        const py = srcY + (entryY - srcY) * prog;
        const pg = ctx.createRadialGradient(px, py, 0, px, py, 14);
        pg.addColorStop(0, "#FFFFFF");
        pg.addColorStop(0.5, "rgba(255, 246, 214, 0.65)");
        pg.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Five Dispersed Spectral Light Beams emerging from the right facet of the prism
      const exitX = cx + prismScale * 0.46;
      const exitY = cy - prismScale * 0.04;
      const targetX = p.galleryMode ? w * 1.04 : w * 0.84;

      const spreadFactor = isAuditingNow ? 1.12 : 1.0;

      SPECTRUM_DIMENSIONS.forEach((dim, idx) => {
        const normIdx = idx - 2; // -2, -1, 0, +1, +2
        const score = getDimensionScore(p.bounty, dim.key, p.demoState);
        const isHovered = st.hoveredBeamIdx === idx;
        const isSelected = p.selectedDimKey === dim.key;
        const isSecWarning = isInjectionDanger && dim.key === "dim_security";
        const isLitAudit = isAuditingNow && idx < Math.max(1, p.auditStage);

        const startX = exitX - prismScale * 0.08;
        const startY = exitY + normIdx * prismScale * 0.065;

        const endY =
          cy +
          normIdx * h * 0.095 * spreadFactor +
          (st.incidentYRatio - 0.5) * -h * 0.18 +
          Math.sin(time * 1.1 + idx * 0.9) * 10;

        const cp1X = startX + (targetX - startX) * 0.34;
        const cp1Y = startY + (endY - startY) * 0.28 + normIdx * 16;
        const cp2X = startX + (targetX - startX) * 0.68;
        const cp2Y = endY - normIdx * 10;

        const pts: Array<{ x: number; y: number }> = [];
        for (let s = 0; s <= BEAM_SAMPLES; s++) {
          const t = s / BEAM_SAMPLES;
          const mt = 1 - t;
          let bx =
            mt * mt * mt * startX +
            3 * mt * mt * t * cp1X +
            3 * mt * t * t * cp2X +
            t * t * t * targetX;
          let by =
            mt * mt * mt * startY +
            3 * mt * mt * t * cp1Y +
            3 * mt * t * t * cp2Y +
            t * t * t * endY;

          // Gentle liquid-light wave + cursor magnetic bend
          by += Math.sin(t * 5.2 - time * 1.8 + idx) * (2.5 + t * 5.5);
          const mdx = bx - st.mouseX;
          const mdy = by - st.mouseY;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 150) {
            const bend = ((1 - mdist / 150) ** 2) * 18;
            by += (mdy >= 0 ? 1 : -1) * bend;
          }
          pts.push({ x: bx, y: by });
        }
        st.beamPaths[idx] = pts;

        const [r, g, b] = isSecWarning ? [225, 29, 72] : dim.rgb;
        const intensity =
          isHovered || isSelected || isLitAudit || isSecWarning
            ? 1.0
            : score > 0
              ? 0.58 + (score / 100) * 0.34
              : 0.66;

        ctx.save();
        // Outer luminous rainbow ribbon glow
        ctx.beginPath();
        pts.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        const outerGrad = ctx.createLinearGradient(startX, startY, targetX, endY);
        outerGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.65 * intensity})`);
        outerGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${0.38 * intensity})`);
        outerGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${0.08 * intensity})`);
        ctx.strokeStyle = outerGrad;
        ctx.lineWidth = isHovered || isSelected ? 26 : isSecWarning ? 24 : 18;
        ctx.lineCap = "round";
        ctx.stroke();

        // Mid vivid spectral band
        const midGrad = ctx.createLinearGradient(startX, startY, targetX, endY);
        midGrad.addColorStop(0, `rgba(255, 255, 255, ${0.85 * intensity})`);
        midGrad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, ${0.82 * intensity})`);
        midGrad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${0.52 * intensity})`);
        midGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${0.14 * intensity})`);
        ctx.strokeStyle = midGrad;
        ctx.lineWidth = isHovered || isSelected ? 7.5 : 5.2;
        ctx.stroke();

        // Inner bright filament highlight
        ctx.strokeStyle = `rgba(255, 255, 255, ${isHovered || isSelected ? 0.92 : 0.62 * intensity})`;
        ctx.lineWidth = isHovered || isSelected ? 2.2 : 1.3;
        ctx.stroke();

        // Traveling validator photon along each spectral band
        const photonSpeed = isAuditingNow ? 0.85 : isHovered ? 0.6 : 0.32;
        const pProg = (time * photonSpeed + idx * 0.21) % 1;
        const pIdx = Math.min(BEAM_SAMPLES, Math.floor(pProg * BEAM_SAMPLES));
        const pPt = pts[pIdx];
        if (pPt) {
          const pGrad = ctx.createRadialGradient(pPt.x, pPt.y, 0, pPt.x, pPt.y, 13);
          pGrad.addColorStop(0, "#FFFFFF");
          pGrad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, 0.88)`);
          pGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(pPt.x, pPt.y, 13, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle floating spectral wavelength tag along the beam (at ~46% length)
        const tagPt = pts[Math.floor(BEAM_SAMPLES * 0.46)];
        if (tagPt) {
          ctx.save();
          ctx.globalAlpha = isHovered || isSelected ? 1 : 0.72;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          const labelText =
            p.demoState?.active || dim.key === "dim_consensus" ? dim.code : score > 0 ? `${dim.code} · ${score}` : dim.code;
          const tw = ctx.measureText(labelText).width + 14;
          const tx = tagPt.x - tw / 2;
          const ty = tagPt.y - 10;

          ctx.fillStyle =
            isHovered || isSelected
              ? "rgba(255, 252, 245, 0.95)"
              : "rgba(255, 252, 245, 0.76)";
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${isHovered || isSelected ? 0.9 : 0.55})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(tx, ty, tw, 20, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#2A231C";
          ctx.textAlign = "center";
          ctx.fillText(labelText, tagPt.x, ty + 13.2);
          ctx.restore();
        }

        ctx.restore();
      });

      // 4. Liquid-Gold Escrow Payout Particles streaming along beams when RELEASED
      if (isReleased && Math.random() < 0.35) {
        st.goldParticles.push({
          beamIdx: Math.floor(Math.random() * 5),
          t: 0.02,
          speed: 0.006 + Math.random() * 0.008,
          size: 2.0 + Math.random() * 2.4,
          alpha: 0.9,
        });
      }
      st.goldParticles = st.goldParticles.filter((gp) => {
        gp.t += gp.speed;
        if (gp.t >= 0.98) return false;
        const path = st.beamPaths[gp.beamIdx];
        if (!path || path.length === 0) return false;
        const pt = path[Math.min(path.length - 1, Math.floor(gp.t * (path.length - 1)))];
        ctx.save();
        const gg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, gp.size * 3.5);
        gg.addColorStop(0, "#FFF9DB");
        gg.addColorStop(0.45, "rgba(234, 179, 8, 0.92)");
        gg.addColorStop(1, "rgba(234, 179, 8, 0)");
        ctx.fillStyle = gg;
        ctx.globalAlpha = gp.alpha * (1 - gp.t * 0.5);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, gp.size * 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return true;
      });

      // 5. Render the 3D Cut Crystal Prism (Back Facets -> Internal Rainbow Core -> Front Facets -> Diamond Edges)
      const projected: ProjectedVertex[] = PRISM_MODEL.vertices.map((v) => {
        const wv = rotateVec3(v, st.rotY, st.rotX, st.rotZ);
        const persp = 4.4 / (4.4 - wv.z);
        return {
          x: cx + wv.x * prismScale * persp,
          y: cy + wv.y * prismScale * persp,
          z: wv.z,
          world: wv,
        };
      });

      // Soft warm limestone shadow directly beneath the levitating crystal
      ctx.save();
      const shadowY = cy + prismScale * 1.28;
      const shGrad = ctx.createRadialGradient(
        cx + 8,
        shadowY,
        prismScale * 0.08,
        cx + 8,
        shadowY,
        prismScale * 0.92
      );
      shGrad.addColorStop(0, "rgba(88, 68, 44, 0.20)");
      shGrad.addColorStop(0.55, "rgba(110, 88, 62, 0.08)");
      shGrad.addColorStop(1, "rgba(110, 88, 62, 0)");
      ctx.fillStyle = shGrad;
      ctx.scale(1, 0.34);
      ctx.beginPath();
      ctx.arc(cx + 8, shadowY / 0.34, prismScale * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const lightDir = normalizeVec3({ x: -0.65, y: -0.52, z: 0.55 });
      const viewDir: Vec3 = { x: 0, y: 0, z: 1 };

      interface RenderFacet {
        pts: [ProjectedVertex, ProjectedVertex, ProjectedVertex];
        avgZ: number;
        frontFacing: boolean;
        normal: Vec3;
        tint: [number, number, number];
        refractWeight: number;
        index: number;
      }

      const renderFacets: RenderFacet[] = PRISM_MODEL.facets.map((f, idx) => {
        const p0 = projected[f.indices[0]];
        const p1 = projected[f.indices[1]];
        const p2 = projected[f.indices[2]];
        const e1 = subVec3(p1.world, p0.world);
        const e2 = subVec3(p2.world, p0.world);
        const normal = normalizeVec3(crossVec3(e1, e2));
        // Screen-space winding check
        const cross2d =
          (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
        return {
          pts: [p0, p1, p2],
          avgZ: (p0.z + p1.z + p2.z) / 3,
          frontFacing: cross2d < 0,
          normal: cross2d < 0 ? normal : { x: -normal.x, y: -normal.y, z: -normal.z },
          tint: f.tint,
          refractWeight: f.refractWeight,
          index: idx,
        };
      });

      const drawFacet = (rf: RenderFacet) => {
        const [p0, p1, p2] = rf.pts;
        const ndl = Math.max(0, dotVec3(rf.normal, lightDir));
        const halfVec = normalizeVec3({
          x: lightDir.x + viewDir.x,
          y: lightDir.y + viewDir.y,
          z: lightDir.z + viewDir.z,
        });
        const spec = Math.pow(Math.max(0, dotVec3(rf.normal, halfVec)), 18);
        const fresnel = Math.pow(1 - Math.abs(dotVec3(rf.normal, viewDir)), 2.2);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();

        const [tr, tg, tb] = rf.tint;
        const grad = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
        if (!rf.frontFacing) {
          // Back internal facets: subtle refracted sapphire/amber crystal depth
          grad.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 0.24)`);
          grad.addColorStop(0.55, `rgba(176, 166, 154, 0.18)`);
          grad.addColorStop(1, `rgba(255, 255, 255, 0.34)`);
        } else {
          const baseAlpha = 0.22 + ndl * 0.28 + fresnel * 0.24;
          const sheenColor = isInjectionDanger
            ? `rgba(254, 205, 211, ${0.42 + spec * 0.4})`
            : isReleased
              ? `rgba(255, 246, 212, ${0.38 + spec * 0.45})`
              : `rgba(255, 255, 255, ${0.34 + spec * 0.55})`;
          grad.addColorStop(0, sheenColor);
          grad.addColorStop(0.52, `rgba(${tr}, ${tg}, ${tb}, ${baseAlpha})`);
          grad.addColorStop(
            1,
            `rgba(${Math.max(120, tr - 48)}, ${Math.max(115, tg - 44)}, ${Math.max(110, tb - 38)}, ${baseAlpha * 0.72})`
          );
        }
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp internal spectral dispersion glint on angled front facets
        if (rf.frontFacing && fresnel > 0.32) {
          const prismColor =
            SPECTRUM_DIMENSIONS[rf.index % SPECTRUM_DIMENSIONS.length].rgb;
          ctx.fillStyle = `rgba(${prismColor[0]}, ${prismColor[1]}, ${prismColor[2]}, ${fresnel * 0.18})`;
          ctx.fill();
        }
        ctx.restore();
      };

      // Back facets first
      renderFacets
        .filter((f) => !f.frontFacing)
        .sort((a, b) => a.avgZ - b.avgZ)
        .forEach(drawFacet);

      // Internal refracted rainbow dispersion fan inside the crystal body
      ctx.save();
      SPECTRUM_DIMENSIONS.forEach((dim, idx) => {
        const [r, g, b] = isInjectionDanger && idx === 2 ? [225, 29, 72] : dim.rgb;
        const normIdx = idx - 2;
        const innerExitY = exitY + normIdx * prismScale * 0.065;
        const ig = ctx.createLinearGradient(entryX, entryY, exitX, innerExitY);
        ig.addColorStop(0, "rgba(255, 255, 255, 0.82)");
        ig.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.56)`);
        ig.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.72)`);
        ctx.strokeStyle = ig;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(entryX, entryY);
        ctx.lineTo(exitX - prismScale * 0.08, innerExitY);
        ctx.stroke();
      });

      // Entry refraction star flare where white beam strikes the crystal
      const flareR = prismScale * (isAuditingNow ? 0.42 : 0.3);
      const flare = ctx.createRadialGradient(entryX, entryY, 1, entryX, entryY, flareR);
      flare.addColorStop(0, "#FFFFFF");
      flare.addColorStop(0.28, "rgba(255, 250, 232, 0.85)");
      flare.addColorStop(0.65, "rgba(255, 235, 190, 0.24)");
      flare.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(entryX, entryY, flareR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front translucent glass facets
      renderFacets
        .filter((f) => f.frontFacing)
        .sort((a, b) => a.avgZ - b.avgZ)
        .forEach(drawFacet);

      // Razor-crisp diamond bevel edges
      ctx.save();
      PRISM_MODEL.edges.forEach(([aIdx, bIdx]) => {
        const pa = projected[aIdx];
        const pb = projected[bIdx];
        const avgZ = (pa.z + pb.z) * 0.5;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        if (avgZ > -0.05) {
          ctx.strokeStyle = isReleased
            ? "rgba(255, 248, 224, 0.92)"
            : "rgba(255, 255, 255, 0.88)";
          ctx.lineWidth = 1.45;
        } else {
          ctx.strokeStyle = "rgba(154, 140, 122, 0.32)";
          ctx.lineWidth = 0.85;
        }
        ctx.stroke();
      });
      ctx.restore();

      // Anti-Injection Red Security Scanner Sweep when injection is detected or Demo Step 3
      if (isInjectionDanger) {
        const scanOffset = Math.sin(time * 3.4) * prismScale * 1.05;
        const scanY = cy + scanOffset;
        ctx.save();
        const sg = ctx.createLinearGradient(
          cx - prismScale * 1.15,
          scanY,
          cx + prismScale * 1.15,
          scanY
        );
        sg.addColorStop(0, "rgba(225, 29, 72, 0)");
        sg.addColorStop(0.5, "rgba(225, 29, 72, 0.85)");
        sg.addColorStop(1, "rgba(225, 29, 72, 0)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - prismScale * 1.15, scanY);
        ctx.lineTo(cx + prismScale * 1.15, scanY);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Expanding Optical Shockwaves & Caustic Sparks
      st.waves = st.waves.filter((wv) => {
        wv.r += (wv.maxR - wv.r) * 0.06 + 2.2;
        wv.alpha *= 0.94;
        if (wv.alpha < 0.015) return false;
        ctx.save();
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.strokeStyle = wv.color;
        ctx.globalAlpha = wv.alpha;
        ctx.lineWidth = wv.width;
        ctx.stroke();
        ctx.restore();
        return true;
      });

      st.sparks = st.sparks.filter((sp) => {
        sp.life += 1;
        if (sp.life >= sp.maxLife) return false;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        const ratio = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = sp.alpha * ratio;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * ratio, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return true;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const hitTestBeams = (px: number, py: number): number => {
    const st = stateRef.current;
    let bestIdx = -1;
    let bestDist = 20;
    for (let b = 0; b < st.beamPaths.length; b++) {
      const path = st.beamPaths[b];
      for (let i = 4; i < path.length - 2; i += 2) {
        const d = Math.hypot(px - path[i].x, py - path[i].y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = b;
        }
      }
    }
    return bestIdx;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    st.dragging = true;
    st.dragDistance = 0;
    st.lastPtrX = e.clientX;
    st.lastPtrY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    const dx = e.clientX - st.lastPtrX;
    const dy = e.clientY - st.lastPtrY;
    st.mouseX = e.clientX;
    st.mouseY = e.clientY;

    // Update gallery wall light wash
    document.documentElement.style.setProperty("--light-x", `${e.clientX}px`);
    document.documentElement.style.setProperty("--light-y", `${e.clientY}px`);

    if (st.dragging) {
      st.dragDistance += Math.hypot(dx, dy);
      st.rotY += dx * 0.0085;
      st.rotX = Math.max(-0.75, Math.min(0.75, st.rotX + dy * 0.0065));
      st.velY = dx * 0.003;
      st.velX = dy * 0.0022;
      if (st.hoveredBeamIdx !== -1) {
        st.hoveredBeamIdx = -1;
        propsRef.current.onHoverBeam(null);
      }
    } else {
      const hitIdx = hitTestBeams(e.clientX, e.clientY);
      if (hitIdx !== -1) {
        if (hitIdx !== st.hoveredBeamIdx) {
          glassHarpAudio.playBeamHover(hitIdx);
          st.hoveredBeamIdx = hitIdx;
        }
        const dim = SPECTRUM_DIMENSIONS[hitIdx];
        const score = getDimensionScore(
          propsRef.current.bounty,
          dim.key,
          propsRef.current.demoState
        );
        propsRef.current.onHoverBeam({
          dimension: dim,
          score,
          x: e.clientX,
          y: e.clientY,
        });
      } else if (st.hoveredBeamIdx !== -1) {
        st.hoveredBeamIdx = -1;
        propsRef.current.onHoverBeam(null);
      }
    }

    st.lastPtrX = e.clientX;
    st.lastPtrY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    st.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (st.dragDistance >= 6) return;

    const hitIdx = hitTestBeams(e.clientX, e.clientY);
    if (hitIdx !== -1) {
      const dim = SPECTRUM_DIMENSIONS[hitIdx];
      glassHarpAudio.playBeamSelect(hitIdx);
      const nextKey =
        propsRef.current.selectedDimKey === dim.key ? null : dim.key;
      propsRef.current.onSelectDimension(nextKey);
      return;
    }

    // Clicking empty gallery space deselects locked beam & sends a gentle warm ripple
    propsRef.current.onSelectDimension(null);
    st.waves.push({
      x: e.clientX,
      y: e.clientY,
      r: 8,
      maxR: 130,
      alpha: 0.55,
      color: "rgba(234, 179, 8, 0.72)",
      width: 1.5,
    });
  };

  const handleDoubleClick = () => {
    const st = stateRef.current;
    const cx = st.width * st.centerXRatio;
    const cy = st.height * 0.51;
    glassHarpAudio.playOpticalPulse();
    spawnOpticalBurst(cx, cy, "rainbow");
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    st.targetZoom = Math.max(
      0.8,
      Math.min(1.24, st.targetZoom - e.deltaY * 0.00045)
    );
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onPointerLeave={() => {
        stateRef.current.mouseX = -9999;
        stateRef.current.mouseY = -9999;
        stateRef.current.hoveredBeamIdx = -1;
        propsRef.current.onHoverBeam(null);
      }}
      onWheel={handleWheel}
      className="fixed inset-0 z-10 h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
    />
  );
};
