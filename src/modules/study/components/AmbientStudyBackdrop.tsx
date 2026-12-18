import { useEffect, useMemo, useRef } from 'react';
import type { Subject } from '../models/studyTypes';
import { calculateSubjectProgress } from '../state/studyProgress';
import { SUBJECT_ACCENT_STYLES } from './studyTheme';

interface AmbientStudyBackdropProps {
  enabled: boolean;
  subjects: Subject[];
  selectedSubjectId: string | null;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  depth: number;
}

interface SubjectNodeSeed {
  id: string;
  label: string;
  nx: number;
  ny: number;
  progress: number;
  colorHex: string;
  glowHex: string;
  isSelected: boolean;
  phase: number;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

export function AmbientStudyBackdrop({
  enabled,
  subjects,
  selectedSubjectId,
}: AmbientStudyBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, currentX: 0, currentY: 0 });

  const subjectNodes = useMemo<SubjectNodeSeed[]>(() => {
    return subjects.map((subject, index) => {
      const seed = hashSeed(subject.id);
      const progress = calculateSubjectProgress(subject).percent;
      const accentTheme = SUBJECT_ACCENT_STYLES[subject.accent];
      // Spread constellation nodes gracefully across the viewport periphery & upper field
      const angle = ((index * 137.5 + (seed % 40)) * Math.PI) / 180;
      const radiusX = 0.22 + ((seed % 26) / 100);
      const radiusY = 0.18 + (((seed >> 4) % 24) / 100);

      return {
        id: subject.id,
        label: subject.name,
        nx: Math.max(0.12, Math.min(0.88, 0.52 + Math.cos(angle) * radiusX)),
        ny: Math.max(0.14, Math.min(0.84, 0.45 + Math.sin(angle) * radiusY)),
        progress,
        colorHex: accentTheme.ringStrokeHex,
        glowHex: accentTheme.glowHex,
        isSelected: subject.id === selectedSubjectId,
        phase: (seed % 628) / 100,
      };
    });
  }, [subjects, selectedSubjectId]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    // Avoid throwing or spamming in headless environments without 2D canvas
    const isJsdom =
      typeof navigator !== 'undefined' &&
      navigator.userAgent.toLowerCase().includes('jsdom');
    if (isJsdom) {
      return;
    }

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) {
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const particleCount = 46;
    const particles: StarParticle[] = Array.from(
      { length: particleCount },
      (_, idx) => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00018,
        vy: (Math.random() - 0.5) * 0.00016,
        radius: 0.9 + (idx % 3) * 0.55,
        alpha: 0.16 + (idx % 5) * 0.08,
        depth: 0.35 + (idx % 4) * 0.25,
      }),
    );

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const handleMouseMove = (event: MouseEvent) => {
      if (reducedMotion) {
        return;
      }
      const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerRef.current.targetX = nx * 18;
      pointerRef.current.targetY = ny * 14;
    };

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let rafId = 0;
    let startTime = performance.now();

    const renderFrame = (timestamp: number) => {
      const elapsed = (timestamp - startTime) * 0.001;
      const width = window.innerWidth;
      const height = window.innerHeight;

      const ptr = pointerRef.current;
      ptr.currentX += (ptr.targetX - ptr.currentX) * 0.05;
      ptr.currentY += (ptr.targetY - ptr.currentY) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // Ambient drifting particles
      for (const p of particles) {
        if (!reducedMotion) {
          p.x = (p.x + p.vx + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
        }
        const px = p.x * width + ptr.currentX * p.depth;
        const py = p.y * height + ptr.currentY * p.depth;

        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(186, 230, 253, ${p.alpha})`;
        ctx.fill();
      }

      // Compute parallax positions for subject constellation nodes
      const resolvedNodes = subjectNodes.map((node) => {
        const floatX = reducedMotion
          ? 0
          : Math.sin(elapsed * 0.45 + node.phase) * 7;
        const floatY = reducedMotion
          ? 0
          : Math.cos(elapsed * 0.38 + node.phase) * 6;
        return {
          ...node,
          x: node.nx * width + ptr.currentX * 1.15 + floatX,
          y: node.ny * height + ptr.currentY * 1.15 + floatY,
        };
      });

      // Constellation filament links
      for (let i = 0; i < resolvedNodes.length; i += 1) {
        const a = resolvedNodes[i];
        const b = resolvedNodes[(i + 1) % resolvedNodes.length];
        if (!b || a.id === b.id) {
          continue;
        }
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
        grad.addColorStop(0.5, 'rgba(6, 182, 212, 0.14)');
        grad.addColorStop(1, 'rgba(148, 163, 184, 0.08)');
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = a.isSelected || b.isSelected ? 1.25 : 0.85;
        ctx.stroke();
      }

      // Glowing study nodes
      for (const node of resolvedNodes) {
        const haloRadius = node.isSelected ? 42 : 24 + (node.progress / 100) * 14;
        const radial = ctx.createRadialGradient(
          node.x,
          node.y,
          2,
          node.x,
          node.y,
          haloRadius,
        );
        radial.addColorStop(0, node.glowHex);
        radial.addColorStop(1, 'rgba(7, 9, 15, 0)');

        ctx.beginPath();
        ctx.arc(node.x, node.y, haloRadius, 0, Math.PI * 2);
        ctx.fillStyle = radial;
        ctx.fill();

        // Outer progress ring whisper
        if (node.progress > 0) {
          ctx.beginPath();
          ctx.arc(
            node.x,
            node.y,
            node.isSelected ? 11 : 8,
            -Math.PI / 2,
            -Math.PI / 2 + (Math.PI * 2 * node.progress) / 100,
          );
          ctx.strokeStyle = node.colorHex;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Core star dot
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.isSelected ? 4 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = node.isSelected ? '#F8FAFC' : node.colorHex;
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [enabled, subjectNodes]);

  if (!enabled) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="ambient-study-backdrop"
      className="pointer-events-none fixed inset-0 z-0 opacity-75"
    />
  );
}
