import { getCreatureById } from '../data/creatures';
import type { CreatureDef } from '../types';

export function drawCreature(
  ctx: CanvasRenderingContext2D,
  def: CreatureDef,
  x: number,
  y: number,
  size: number,
  time: number,
  facing: number,
  alpha = 1,
  silhouette = false,
  isShiny = false,
  isSpecial = false,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  const s = size;
  const primary = silhouette
    ? 'rgba(20, 28, 52, 0.84)'
    : isShiny
      ? '#fff9dc'
      : def.primaryColor;
  const secondary = silhouette
    ? 'rgba(20, 28, 52, 0.72)'
    : isShiny
      ? '#ffe08a'
      : def.secondaryColor;
  const glow = silhouette
    ? 'rgba(255, 255, 255, 0.08)'
    : isShiny
      ? '#ffe680'
      : def.glowColor;

  // Delicate rotating constellation ring for special conditional creatures
  if (!silhouette && isSpecial) {
    ctx.save();
    ctx.rotate(time * 0.7);
    ctx.strokeStyle = hexToRgba('#ffe394', 0.62);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Soft outer bioluminescent aura
  if (!silhouette) {
    const aura = ctx.createRadialGradient(0, 0, s * 0.15, 0, 0, s * (isShiny ? 2.15 : 1.85));
    aura.addColorStop(0, hexToRgba(glow, isShiny ? 0.56 : 0.42));
    aura.addColorStop(0.55, hexToRgba(glow, 0.14));
    aura.addColorStop(1, hexToRgba(glow, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, s * (isShiny ? 2.15 : 1.85), 0, Math.PI * 2);
    ctx.fill();
  }

  if (facing < 0) ctx.scale(-1, 1);

  switch (def.shape) {
    case 'cloud_fish': {
      const wag = Math.sin(time * 6) * s * 0.18;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, 0);
      ctx.quadraticCurveTo(-s * 1.15, -s * 0.5 + wag, -s * 1.35, -s * 0.15 + wag);
      ctx.quadraticCurveTo(-s * 1.05, wag * 0.4, -s * 1.3, s * 0.35 + wag);
      ctx.quadraticCurveTo(-s * 0.9, s * 0.38, -s * 0.6, 0);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(s * 0.05, -s * 0.08, s * 0.48, 0, Math.PI * 2);
      ctx.arc(-s * 0.32, s * 0.04, s * 0.36, 0, Math.PI * 2);
      ctx.arc(s * 0.38, s * 0.06, s * 0.36, 0, Math.PI * 2);
      ctx.ellipse(0, s * 0.1, s * 0.68, s * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!silhouette) {
        ctx.fillStyle = '#3b2d4a';
        ctx.beginPath();
        ctx.arc(s * 0.42, -s * 0.02, s * 0.085, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = secondary;
        ctx.globalAlpha = alpha * 0.6;
        ctx.beginPath();
        ctx.arc(s * 0.28, s * 0.13, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dragonfly': {
      const wing = Math.sin(time * 16) * 0.28;
      ctx.fillStyle = silhouette ? primary : hexToRgba(glow, 0.65);
      ctx.save();
      ctx.rotate(-0.45 + wing);
      ctx.beginPath();
      ctx.ellipse(s * 0.05, -s * 0.55, s * 0.28, s * 0.62, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(-0.1 - wing * 0.8);
      ctx.beginPath();
      ctx.ellipse(-s * 0.2, -s * 0.4, s * 0.22, s * 0.48, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = primary;
      ctx.lineWidth = s * 0.22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.95, s * 0.08);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.02, s * 0.52, -s * 0.02);
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(s * 0.56, -s * 0.03, s * 0.23, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'paper_crane': {
      const flap = Math.sin(time * 4.8) * s * 0.45;
      ctx.fillStyle = primary;
      ctx.globalAlpha = alpha * 0.8;
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, 0);
      ctx.lineTo(s * 0.15, -s * 0.95 + flap * 0.7);
      ctx.lineTo(s * 0.45, -s * 0.05);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(-s * 1.1, -s * 0.25 - flap * 0.15);
      ctx.lineTo(-s * 0.2, s * 0.18);
      ctx.lineTo(s * 0.42, s * 0.08);
      ctx.lineTo(s * 0.88, -s * 0.45);
      ctx.lineTo(s * 1.12, -s * 0.32);
      ctx.lineTo(s * 0.78, -s * 0.22);
      ctx.lineTo(s * 0.32, s * 0.28);
      ctx.lineTo(-s * 0.35, s * 0.28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, s * 0.08);
      ctx.lineTo(-s * 0.05, -s * 0.85 - flap * 0.65);
      ctx.lineTo(s * 0.48, s * 0.05);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'jelly': {
      const pulse = Math.sin(time * 3.6) * s * 0.1;
      ctx.strokeStyle = silhouette ? primary : hexToRgba(glow, 0.78);
      ctx.lineWidth = Math.max(1.5, s * 0.11);
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const tx = i * s * 0.23;
        const sway = Math.sin(time * 4 + i * 0.9) * s * 0.22;
        ctx.beginPath();
        ctx.moveTo(tx, s * 0.15);
        ctx.quadraticCurveTo(tx + sway, s * 0.65, tx - sway * 0.6, s * 1.24);
        ctx.stroke();
      }
      ctx.fillStyle = silhouette ? primary : hexToRgba(primary, 0.88);
      ctx.beginPath();
      ctx.arc(0, s * 0.05, s * 0.65 + pulse * 0.6, Math.PI, 0, false);
      ctx.quadraticCurveTo(s * 0.4, s * 0.32, 0, s * 0.2);
      ctx.quadraticCurveTo(-s * 0.4, s * 0.32, -(s * 0.65 + pulse * 0.6), s * 0.05);
      ctx.closePath();
      ctx.fill();

      if (!silhouette) {
        ctx.fillStyle = secondary;
        for (let i = 0; i < 3; i++) {
          const sx = (i - 1) * s * 0.26;
          const sy = -s * 0.16 + Math.sin(time * 3 + i) * s * 0.07;
          ctx.beginPath();
          ctx.arc(sx, sy, s * 0.075, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'lantern_fish': {
      const wag = Math.sin(time * 5.2) * s * 0.2;
      ctx.fillStyle = silhouette ? primary : hexToRgba(glow, 0.82);
      ctx.beginPath();
      ctx.moveTo(-s * 0.52, 0);
      ctx.lineTo(-s * 1.15, -s * 0.45 + wag);
      ctx.lineTo(-s * 1.15, s * 0.45 + wag);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.68, s * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!silhouette) {
        ctx.strokeStyle = primary;
        ctx.lineWidth = Math.max(1.4, s * 0.09);
        ctx.beginPath();
        ctx.moveTo(s * 0.35, -s * 0.34);
        ctx.quadraticCurveTo(s * 0.82, -s * 0.72, s * 0.96, -s * 0.24);
        ctx.stroke();
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(s * 0.96, -s * 0.24, s * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#332230';
        ctx.beginPath();
        ctx.arc(s * 0.38, -s * 0.06, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'moth': {
      const flap = 0.65 + Math.sin(time * 7.5) * 0.28;
      ctx.save();
      ctx.scale(1, flap);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-s * 0.6, -s * 1.15, -s * 1.25, -s * 0.55, -s * 0.95, s * 0.25);
      ctx.bezierCurveTo(-s * 0.75, s * 0.78, -s * 0.25, s * 0.55, 0, s * 0.12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 0.6, -s * 1.15, s * 1.25, -s * 0.55, s * 0.95, s * 0.25);
      ctx.bezierCurveTo(s * 0.75, s * 0.78, s * 0.25, s * 0.55, 0, s * 0.12);
      ctx.fill();

      if (!silhouette) {
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(-s * 0.56, -s * 0.18, s * 0.16, 0, Math.PI * 2);
        ctx.arc(s * 0.56, -s * 0.18, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = silhouette ? primary : '#efe6ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.16, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'star_fish': {
      const wag = Math.sin(time * 7.5) * s * 0.18;
      if (!silhouette) {
        const grad = ctx.createLinearGradient(-s * 1.45, 0, s * 0.3, 0);
        grad.addColorStop(0, hexToRgba(glow, 0));
        grad.addColorStop(1, hexToRgba(primary, 0.95));
        ctx.strokeStyle = grad;
        ctx.lineWidth = s * 0.38;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s * 1.4, wag);
        ctx.quadraticCurveTo(-s * 0.6, -wag * 0.5, s * 0.05, 0);
        ctx.stroke();
      }
      drawSparkle(ctx, s * 0.2, 0, s * 0.68, primary);
      break;
    }

    case 'crescent': {
      ctx.rotate(Math.sin(time * 2.2) * 0.16);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, 0.45, Math.PI * 2 - 0.45, false);
      ctx.quadraticCurveTo(-s * 0.08, 0, Math.cos(0.45) * s * 0.68, -Math.sin(0.45) * s * 0.68);
      ctx.closePath();
      ctx.fill();
      if (!silhouette) drawSparkle(ctx, s * 0.35, -s * 0.28, s * 0.28, secondary);
      break;
    }

    case 'whale': {
      const wag = Math.sin(time * 2.6) * s * 0.14;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, 0);
      ctx.quadraticCurveTo(-s * 1.15, -s * 0.4 + wag, -s * 1.38, -s * 0.25 + wag);
      ctx.quadraticCurveTo(-s * 1.12, s * 0.05 + wag * 0.4, -s * 1.32, s * 0.36 + wag);
      ctx.quadraticCurveTo(-s * 1.0, s * 0.25, -s * 0.65, s * 0.14);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.92, s * 0.48, -0.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = secondary;
      ctx.globalAlpha = alpha * (silhouette ? 1 : 0.88);
      ctx.beginPath();
      ctx.arc(-s * 0.28, -s * 0.34, s * 0.26, 0, Math.PI * 2);
      ctx.arc(s * 0.05, -s * 0.42, s * 0.28, 0, Math.PI * 2);
      ctx.arc(s * 0.36, -s * 0.3, s * 0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      if (!silhouette) {
        ctx.fillStyle = hexToRgba(glow, 0.45);
        ctx.beginPath();
        ctx.ellipse(s * 0.15, s * 0.22, s * 0.62, s * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#253457';
        ctx.beginPath();
        ctx.arc(s * 0.56, -s * 0.02, s * 0.07, 0, Math.PI * 2);
        ctx.fill();
        const puffY = -s * 0.65 - ((time * 18) % (s * 0.5));
        const puffAlpha = 1 - ((time * 18) % (s * 0.5)) / (s * 0.5);
        ctx.fillStyle = hexToRgba('#ffffff', puffAlpha * 0.7);
        ctx.beginPath();
        ctx.arc(s * 0.42, puffY, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'aurora_bird': {
      const flap = Math.sin(time * 5.2) * s * 0.48;
      if (!silhouette) {
        const tailGrad = ctx.createLinearGradient(-s * 1.6, 0, 0, 0);
        tailGrad.addColorStop(0, hexToRgba(secondary, 0));
        tailGrad.addColorStop(0.55, hexToRgba(secondary, 0.85));
        tailGrad.addColorStop(1, hexToRgba(primary, 0.95));
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = s * 0.18;
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(-s * 0.25, i * s * 0.08);
          ctx.quadraticCurveTo(
            -s * 0.95,
            i * s * 0.28 + Math.sin(time * 5 + i) * s * 0.22,
            -s * 1.65,
            i * s * 0.2 - Math.cos(time * 4 + i) * s * 0.25,
          );
          ctx.stroke();
        }
      }
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, 0);
      ctx.quadraticCurveTo(s * 0.1, -s * 1.15 - flap * 0.55, s * 0.55, -s * 0.25 - flap * 0.3);
      ctx.quadraticCurveTo(s * 0.25, s * 0.12, -s * 0.25, 0);
      ctx.fill();
      ctx.fillStyle = silhouette ? primary : secondary;
      ctx.globalAlpha = alpha * 0.78;
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * 0.06);
      ctx.quadraticCurveTo(-s * 0.05, s * 0.78 + flap * 0.45, s * 0.42, s * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(s * 0.15, 0, s * 0.52, s * 0.22, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s * 0.65, -s * 0.1, s * 0.19, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bottle': {
      ctx.rotate(Math.sin(time * 2.5) * 0.22);
      ctx.fillStyle = silhouette ? primary : hexToRgba('#e2f7ff', 0.42);
      ctx.strokeStyle = silhouette ? primary : 'rgba(255, 248, 232, 0.85)';
      ctx.lineWidth = Math.max(1.4, s * 0.09);
      ctx.beginPath();
      ctx.roundRect(-s * 0.38, -s * 0.28, s * 0.76, s * 0.92, s * 0.24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = silhouette ? primary : '#e7b589';
      ctx.beginPath();
      ctx.roundRect(-s * 0.2, -s * 0.66, s * 0.4, s * 0.24, s * 0.06);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = '#fff0b3';
        ctx.save();
        ctx.rotate(-0.22);
        ctx.beginPath();
        ctx.roundRect(-s * 0.16, -s * 0.05, s * 0.32, s * 0.52, s * 0.08);
        ctx.fill();
        ctx.restore();
        drawSparkle(ctx, 0, s * 0.16, s * 0.25, '#8cffed');
      }
      break;
    }

    case 'frog': {
      // Cute floating cloud frog
      const kick = Math.sin(time * 4.5) * s * 0.1;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(-s * 0.48, s * 0.28 + kick, s * 0.28, s * 0.18, -0.4, 0, Math.PI * 2);
      ctx.ellipse(s * 0.48, s * 0.28 - kick, s * 0.28, s * 0.18, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.06, s * 0.62, s * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      // Eye bumps
      ctx.beginPath();
      ctx.arc(-s * 0.28, -s * 0.36, s * 0.22, 0, Math.PI * 2);
      ctx.arc(s * 0.28, -s * 0.36, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.ellipse(0, s * 0.22, s * 0.38, s * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#253c3d';
        ctx.beginPath();
        ctx.arc(-s * 0.28, -s * 0.37, s * 0.085, 0, Math.PI * 2);
        ctx.arc(s * 0.28, -s * 0.37, s * 0.085, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'koi': {
      // Graceful flowing koi with spotted accent
      const wag = Math.sin(time * 5.2) * s * 0.2;
      ctx.fillStyle = silhouette ? primary : secondary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.62, 0);
      ctx.quadraticCurveTo(-s * 1.12, -s * 0.55 + wag, -s * 1.32, -s * 0.15 + wag);
      ctx.quadraticCurveTo(-s * 1.05, wag * 0.4, -s * 1.28, s * 0.4 + wag);
      ctx.quadraticCurveTo(-s * 0.85, s * 0.35, -s * 0.62, 0);
      ctx.fill();

      // Side fins
      ctx.fillStyle = silhouette ? primary : hexToRgba(secondary, 0.72);
      ctx.beginPath();
      ctx.ellipse(s * 0.08, s * 0.36, s * 0.36, s * 0.16, 0.55, 0, Math.PI * 2);
      ctx.ellipse(s * 0.08, -s * 0.32, s * 0.34, s * 0.15, -0.55, 0, Math.PI * 2);
      ctx.fill();

      // Sleek body
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.78, s * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!silhouette) {
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(s * 0.24, -s * 0.08, s * 0.18, 0, Math.PI * 2);
        ctx.arc(-s * 0.26, s * 0.06, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#332230';
        ctx.beginPath();
        ctx.arc(s * 0.52, -s * 0.08, s * 0.065, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'turtle': {
      const paddle = Math.sin(time * 2.8) * 0.22;
      ctx.fillStyle = silhouette ? primary : hexToRgba(primary, 0.85);
      // Flippers
      ctx.save();
      ctx.rotate(paddle);
      ctx.beginPath();
      ctx.ellipse(s * 0.25, s * 0.45, s * 0.34, s * 0.15, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.rotate(-paddle);
      ctx.beginPath();
      ctx.ellipse(-s * 0.35, s * 0.4, s * 0.25, s * 0.12, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Head
      ctx.beginPath();
      ctx.ellipse(s * 0.78, s * 0.02, s * 0.28, s * 0.2, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Cloud-patterned dome shell
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, s * 0.08, s * 0.68, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = secondary;
        ctx.globalAlpha = alpha * 0.75;
        ctx.beginPath();
        ctx.arc(-s * 0.2, -s * 0.26, s * 0.2, 0, Math.PI * 2);
        ctx.arc(s * 0.16, -s * 0.22, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#253c3d';
        ctx.beginPath();
        ctx.arc(s * 0.86, -s * 0.02, s * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'umbrella': {
      ctx.rotate(Math.sin(time * 2.1) * 0.16);
      // Handle
      ctx.strokeStyle = silhouette ? primary : secondary;
      ctx.lineWidth = Math.max(1.8, s * 0.1);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.25);
      ctx.lineTo(0, s * 0.75);
      ctx.arc(s * 0.16, s * 0.75, s * 0.16, Math.PI, 0, true);
      ctx.stroke();

      // Canopy
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, -s * 0.08, s * 0.84, Math.PI, 0, false);
      ctx.quadraticCurveTo(s * 0.42, -s * 0.22, 0, -s * 0.08);
      ctx.quadraticCurveTo(-s * 0.42, -s * 0.22, -s * 0.84, -s * 0.08);
      ctx.closePath();
      ctx.fill();

      if (!silhouette) {
        ctx.strokeStyle = hexToRgba(secondary, 0.75);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.92);
        ctx.lineTo(0, -s * 0.1);
        ctx.moveTo(0, -s * 0.92);
        ctx.quadraticCurveTo(-s * 0.35, -s * 0.45, -s * 0.42, -s * 0.12);
        ctx.moveTo(0, -s * 0.92);
        ctx.quadraticCurveTo(s * 0.35, -s * 0.45, s * 0.42, -s * 0.12);
        ctx.stroke();
      }
      break;
    }

    case 'octopus': {
      const pulse = Math.sin(time * 3.8) * s * 0.06;
      // Curled glowing arms
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(2, s * 0.16);
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const ax = i * s * 0.22;
        const sway = Math.sin(time * 4.2 + i * 1.1) * s * 0.24;
        ctx.beginPath();
        ctx.moveTo(ax, s * 0.12);
        ctx.quadraticCurveTo(ax + sway, s * 0.55, ax - sway * 0.7, s * 0.96);
        ctx.stroke();
      }
      // Round cosmic head
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, -s * 0.14, s * 0.56 + pulse, 0, Math.PI * 2);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(-s * 0.18, -s * 0.34, s * 0.12, 0, Math.PI * 2);
        ctx.arc(s * 0.22, -s * 0.24, s * 0.09, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#241b3d';
        ctx.beginPath();
        ctx.arc(-s * 0.15, -s * 0.06, s * 0.075, 0, Math.PI * 2);
        ctx.arc(s * 0.2, -s * 0.06, s * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dragon': {
      // Serpentine sky dragon with whiskers and glowing dorsal mane
      ctx.strokeStyle = primary;
      ctx.lineWidth = s * 0.36;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const dx = -s * 1.25 + t * s * 2.05;
        const dy = Math.sin(t * Math.PI * 2.1 - time * 3.8) * s * 0.32;
        if (i === 0) ctx.moveTo(dx, dy);
        else ctx.lineTo(dx, dy);
      }
      ctx.stroke();

      // Golden dorsal crests
      if (!silhouette) {
        ctx.fillStyle = secondary;
        for (let i = 2; i <= 8; i += 2) {
          const t = i / 10;
          const dx = -s * 1.25 + t * s * 2.05;
          const dy = Math.sin(t * Math.PI * 2.1 - time * 3.8) * s * 0.32 - s * 0.24;
          ctx.beginPath();
          ctx.arc(dx, dy, s * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Head + horns
      const headY = Math.sin(Math.PI * 2.1 - time * 3.8) * s * 0.32;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(s * 0.85, headY, s * 0.36, s * 0.24, -0.1, 0, Math.PI * 2);
      ctx.fill();
      if (!silhouette) {
        ctx.strokeStyle = secondary;
        ctx.lineWidth = Math.max(1.5, s * 0.08);
        ctx.beginPath();
        ctx.moveTo(s * 0.68, headY - s * 0.18);
        ctx.lineTo(s * 0.42, headY - s * 0.48);
        ctx.moveTo(s * 1.12, headY + s * 0.06);
        ctx.quadraticCurveTo(s * 1.42, headY + s * 0.18, s * 1.32, headY + s * 0.34);
        ctx.stroke();
        ctx.fillStyle = '#1b2640';
        ctx.beginPath();
        ctx.arc(s * 0.96, headY - s * 0.05, s * 0.065, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'fox_origami': {
      const sway = Math.sin(time * 3.4) * s * 0.08;
      // Fluffy folded tail
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, s * 0.1);
      ctx.lineTo(-s * 1.15, -s * 0.3 + sway);
      ctx.lineTo(-s * 0.75, s * 0.45 + sway);
      ctx.closePath();
      ctx.fill();
      // Body triangle
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, s * 0.42);
      ctx.lineTo(s * 0.1, -s * 0.15);
      ctx.lineTo(s * 0.52, s * 0.42);
      ctx.closePath();
      ctx.fill();
      // Head & pointed ears
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.08);
      ctx.lineTo(s * 0.02, -s * 0.72);
      ctx.lineTo(s * 0.28, -s * 0.36);
      ctx.lineTo(s * 0.48, -s * 0.7);
      ctx.lineTo(s * 0.58, -s * 0.14);
      ctx.lineTo(s * 0.88, -s * 0.02);
      ctx.lineTo(s * 0.35, s * 0.22);
      ctx.closePath();
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = '#33202a';
        ctx.beginPath();
        ctx.arc(s * 0.44, -s * 0.14, s * 0.065, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'sky_lantern': {
      ctx.rotate(Math.sin(time * 2) * 0.1);
      // Warm tassel
      ctx.strokeStyle = silhouette ? primary : secondary;
      ctx.lineWidth = Math.max(1.6, s * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.58);
      ctx.lineTo(Math.sin(time * 4) * s * 0.12, s * 1.05);
      ctx.stroke();

      // Trapezoid glowing lantern shade
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, -s * 0.62);
      ctx.lineTo(s * 0.42, -s * 0.62);
      ctx.lineTo(s * 0.62, s * 0.36);
      ctx.lineTo(s * 0.38, s * 0.58);
      ctx.lineTo(-s * 0.38, s * 0.58);
      ctx.lineTo(-s * 0.62, s * 0.36);
      ctx.closePath();
      ctx.fill();

      if (!silhouette) {
        ctx.fillStyle = '#fffef0';
        ctx.beginPath();
        ctx.arc(0, s * 0.12, s * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(secondary, 0.72);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-s * 0.42, -s * 0.62);
        ctx.lineTo(s * 0.42, -s * 0.62);
        ctx.moveTo(-s * 0.55, 0);
        ctx.lineTo(s * 0.55, 0);
        ctx.stroke();
      }
      break;
    }
  }

  // Shiny Ánh Sao twinkling star badge on the creature
  if (!silhouette && isShiny) {
    const twinkle = 0.7 + Math.sin(time * 6.5) * 0.3;
    drawSparkle(ctx, s * 0.62, -s * 0.68, s * 0.3 * twinkle, '#fff5a8');
    drawSparkle(ctx, -s * 0.58, s * 0.45, s * 0.2 * twinkle, '#b8fff3');
  }

  ctx.restore();
}

export function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderCreatureThumbnail(
  canvas: HTMLCanvasElement,
  id: string,
  discovered: boolean,
  hasShiny = false,
): void {
  const def = getCreatureById(id);
  if (!def) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const scale = Math.min(w, h) / (def.size * 3.15);
  const drawSize = def.size * Math.min(scale, 1.05);
  drawCreature(
    ctx,
    def,
    w / 2,
    h / 2,
    drawSize,
    0.45,
    1,
    discovered ? 1 : 0.72,
    !discovered,
    discovered && hasShiny,
    discovered && def.rarity === 'special',
  );
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
