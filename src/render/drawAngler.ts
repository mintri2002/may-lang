import { getOutfitById } from '../data/gear';
import type { OutfitDef, OutfitId } from '../types';
import { drawSparkle, hexToRgba } from './drawCreatures';

export function drawAngler(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  outfit: OutfitDef,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const sway = Math.sin(time * 2.1) * 2.2;
  const hairSway = Math.sin(time * 2.4 + 0.6) * 2.4;

  // Floating golden crescent halo behind head for Nebula Spirit
  if (outfit.id === 'nebula_spirit') {
    const halo = ctx.createRadialGradient(0, -39, 4, 0, -39, 24);
    halo.addColorStop(0, hexToRgba(outfit.accentColor, 0.35));
    halo.addColorStop(1, hexToRgba(outfit.accentColor, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -39, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -40 + Math.sin(time * 1.8) * 1.2);
    ctx.fillStyle = outfit.hatColor;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0.35, Math.PI * 2 - 0.35, false);
    ctx.quadraticCurveTo(-4, 0, Math.cos(0.35) * 14, -Math.sin(0.35) * 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Flowing scarf / ribbon / cape tail behind character
  if (outfit.id === 'traveler' || outfit.id === 'sky_captain') {
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.moveTo(-4, -27);
    ctx.quadraticCurveTo(-18, -24 + sway, -24, -15 + sway * 1.4);
    ctx.quadraticCurveTo(-16, -13 + sway, -4, -21);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.id === 'nebula_spirit') {
    ctx.fillStyle = hexToRgba(outfit.accentColor, 0.72);
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.quadraticCurveTo(-20, -14 + sway, -23, -3 + sway);
    ctx.quadraticCurveTo(-14, -2, -4, -18);
    ctx.closePath();
    ctx.fill();
  }

  // Long flowing back hair for Nebula Spirit or Sakura Kimono ribbon
  if (outfit.id === 'nebula_spirit') {
    ctx.fillStyle = outfit.hairColor;
    ctx.beginPath();
    ctx.moveTo(-8, -36);
    ctx.quadraticCurveTo(-15 + hairSway * 0.5, -20, -11 + hairSway, -6);
    ctx.quadraticCurveTo(-2, -10, 4, -26);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.id === 'sakura_kimono') {
    // Cozy side hair bun
    ctx.fillStyle = outfit.hairColor;
    ctx.beginPath();
    ctx.arc(-8.5, -40, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outfit.hatColor;
    ctx.beginPath();
    ctx.arc(-9.5, -42, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cloak / body
  ctx.fillStyle = outfit.cloakColor;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.quadraticCurveTo(-11, -24, 0, -28);
  ctx.quadraticCurveTo(11, -24, 13, 0);
  ctx.closePath();
  ctx.fill();

  // Outfit-specific torso details
  if (outfit.id === 'traveler') {
    // Cozy scarf collar + shoulder trim
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.roundRect(-8.5, -28.5, 17, 5.2, 2.6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 232, 198, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(9, -4);
    ctx.stroke();
  } else if (outfit.id === 'raincoat') {
    // White buttons & pocket flap
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.arc(0, -19, 1.5, 0, Math.PI * 2);
    ctx.arc(0, -13, 1.5, 0, Math.PI * 2);
    ctx.arc(0, -7, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.roundRect(-8, -28, 16, 4, 2);
    ctx.fill();
  } else if (outfit.id === 'sakura_kimono') {
    // Crossed kimono lapel + coral obi belt
    ctx.strokeStyle = '#fff5f8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, -27);
    ctx.lineTo(3, -15);
    ctx.moveTo(5, -27);
    ctx.lineTo(0, -19);
    ctx.stroke();
    ctx.fillStyle = outfit.accentColor;
    ctx.fillRect(-10.5, -14, 21, 5.5);
  } else if (outfit.id === 'star_witch') {
    // Golden trim & tiny star brooch
    ctx.strokeStyle = outfit.accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.quadraticCurveTo(0, 1, 11, -3);
    ctx.stroke();
    drawSparkle(ctx, 0, -18, 4.2, outfit.accentColor);
    drawSparkle(ctx, -6, -9, 2.2, '#fff5cc');
  } else if (outfit.id === 'sky_captain') {
    // Gold buttons & crisp high collar
    ctx.fillStyle = '#fff8ee';
    ctx.beginPath();
    ctx.roundRect(-7, -28.5, 14, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#ffd978';
    ctx.beginPath();
    ctx.arc(-3.5, -18, 1.3, 0, Math.PI * 2);
    ctx.arc(3.5, -18, 1.3, 0, Math.PI * 2);
    ctx.arc(-3.5, -12, 1.3, 0, Math.PI * 2);
    ctx.arc(3.5, -12, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.fillRect(-7.5, -26.5, 15, 2.6);
  } else if (outfit.id === 'nebula_spirit') {
    // Luminous aurora hem & crystal gem
    ctx.strokeStyle = outfit.accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.quadraticCurveTo(0, 2, 12, -2);
    ctx.stroke();
    drawSparkle(ctx, 0, -17, 4.6, outfit.accentColor);
  }

  // Head (warm cozy skin tone)
  ctx.fillStyle = '#ffe5cf';
  ctx.beginPath();
  ctx.arc(0.5, -36.5, 8.2, 0, Math.PI * 2);
  ctx.fill();

  // Front hair bangs
  ctx.fillStyle = outfit.hairColor;
  ctx.beginPath();
  ctx.arc(0, -39, 8.4, Math.PI * 0.96, Math.PI * 2.04, false);
  ctx.quadraticCurveTo(4, -36, 0, -37.5);
  ctx.quadraticCurveTo(-4, -35.5, -8, -37.5);
  ctx.closePath();
  ctx.fill();

  // Soft rosy cheek & blinking eyes (looking slightly forward toward the rod)
  ctx.fillStyle = 'rgba(247, 150, 160, 0.55)';
  ctx.beginPath();
  ctx.ellipse(5.2, -33.2, 2.0, 1.1, 0, 0, Math.PI * 2);
  ctx.ellipse(-1.4, -33.2, 1.6, 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  const blink = Math.sin(time * 0.85) > 0.96;
  ctx.fillStyle = '#2d2033';
  if (blink) {
    ctx.fillRect(2.6, -35.2, 2.5, 0.9);
    ctx.fillRect(-1.2, -35.2, 2.2, 0.9);
  } else {
    ctx.beginPath();
    ctx.arc(3.8, -35.2, 1.15, 0, Math.PI * 2);
    ctx.arc(-0.1, -35.2, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cozy arm reaching gently to hold the fishing rod
  ctx.fillStyle = outfit.cloakColor;
  ctx.beginPath();
  ctx.ellipse(7.5, -16.5, 4.2, 2.8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe5cf';
  ctx.beginPath();
  ctx.arc(10.2, -17.4, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Headwear per outfit
  drawHeadwear(ctx, outfit, time);

  ctx.restore();
}

function drawHeadwear(
  ctx: CanvasRenderingContext2D,
  outfit: OutfitDef,
  time: number,
): void {
  switch (outfit.id) {
    case 'traveler': {
      // Iconic warm conical straw hat (nón lá)
      ctx.fillStyle = outfit.hatColor;
      ctx.beginPath();
      ctx.moveTo(-17, -40.5);
      ctx.quadraticCurveTo(0, -56.5, 17, -40.5);
      ctx.quadraticCurveTo(0, -37.2, -17, -40.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(155, 118, 62, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-15, -40.5);
      ctx.quadraticCurveTo(0, -38, 15, -40.5);
      ctx.stroke();
      break;
    }

    case 'raincoat': {
      // Cute rounded bear-ear raincoat hood
      ctx.fillStyle = outfit.hatColor;
      ctx.beginPath();
      ctx.arc(-6, -46.5, 3.6, 0, Math.PI * 2);
      ctx.arc(6.5, -46.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0.3, -39.2, 9.8, Math.PI * 0.96, Math.PI * 2.04, false);
      ctx.quadraticCurveTo(0.3, -43.5, -9.4, -39.2);
      ctx.closePath();
      ctx.fill();
      // Cream inner ear circles
      ctx.fillStyle = outfit.accentColor;
      ctx.beginPath();
      ctx.arc(-6, -46.5, 1.7, 0, Math.PI * 2);
      ctx.arc(6.5, -46.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sakura_kimono': {
      // Delicate sakura flower hairpin
      const fx = 6.2;
      const fy = -43.2;
      ctx.fillStyle = '#ffd1e3';
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 - 0.3;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 2.8, fy + Math.sin(a) * 2.8, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe599';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'star_witch': {
      // Wide brim crooked witch hat with dangling star charm
      ctx.fillStyle = outfit.hatColor;
      ctx.beginPath();
      ctx.ellipse(0.5, -41.2, 15, 3.6, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8.5, -41.5);
      ctx.quadraticCurveTo(-4, -56, -12, -57.5);
      ctx.quadraticCurveTo(3, -55, 8.5, -41.5);
      ctx.closePath();
      ctx.fill();
      // Gold band
      ctx.fillStyle = outfit.accentColor;
      ctx.fillRect(-7.5, -44.2, 15, 2.2);
      // Dangling swaying star charm
      const cx = -11.5 + Math.sin(time * 2.5) * 1.4;
      const cy = -51.5;
      ctx.strokeStyle = 'rgba(255, 216, 122, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, -57.5);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      drawSparkle(ctx, cx, cy, 3.6, outfit.accentColor);
      break;
    }

    case 'sky_captain': {
      // Crisp white & navy captain cap with gold emblem
      ctx.fillStyle = outfit.hatColor;
      ctx.beginPath();
      ctx.ellipse(0.5, -44.2, 11.2, 5.2, -0.04, Math.PI, 0, false);
      ctx.lineTo(10.5, -41.5);
      ctx.lineTo(-9.5, -41.5);
      ctx.closePath();
      ctx.fill();
      // Navy band & brim
      ctx.fillStyle = '#1b2847';
      ctx.fillRect(-9.2, -43.2, 19.4, 3);
      ctx.beginPath();
      ctx.ellipse(3.5, -40.3, 8.6, 2.1, 0.06, 0, Math.PI, false);
      ctx.fill();
      // Gold cap emblem
      ctx.fillStyle = '#ffd978';
      ctx.beginPath();
      ctx.arc(0.5, -45.2, 2.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'nebula_spirit': {
      // Small delicate star crown
      drawSparkle(ctx, 0.5, -47.2, 4.4, outfit.hatColor);
      drawSparkle(ctx, -5.5, -45.2, 2.3, outfit.accentColor);
      drawSparkle(ctx, 6.2, -45.2, 2.3, outfit.accentColor);
      break;
    }
  }
}

export function renderOutfitThumbnail(
  canvas: HTMLCanvasElement,
  outfitId: OutfitId,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const outfit = getOutfitById(outfitId);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle backdrop glow behind preview
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 6, w * 0.5, h * 0.45, w * 0.52);
  grad.addColorStop(0, hexToRgba(outfit.accentColor, 0.28));
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  drawAngler(ctx, w * 0.5, h * 0.9, 0.35, outfit, Math.min(w / 62, h / 66));
}
