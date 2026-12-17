import Phaser from 'phaser';
import { PAL } from './palette';

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * Draws a crisp pixel-art sprite onto a Phaser canvas texture and adds
 * a clean 1px #1e1a2e outline around all non-transparent pixels.
 */
function makeOutlinedTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: DrawFn,
  outline = true,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  draw(ctx, w, h);

  if (outline) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const out = new Uint8ClampedArray(d);
    const inkR = 0x1e;
    const inkG = 0x1a;
    const inkB = 0x2e;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] > 20) continue;
        let hasNeighbor = false;
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (d[(ny * w + nx) * 4 + 3] > 20) {
            hasNeighbor = true;
            break;
          }
        }
        if (hasNeighbor) {
          out[i] = inkR;
          out[i + 1] = inkG;
          out[i + 2] = inkB;
          out[i + 3] = 255;
        }
      }
    }
    img.data.set(out);
    ctx.putImageData(img, 0, 0);
  }

  tex.refresh();
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawHeroFrame(
  ctx: CanvasRenderingContext2D,
  coat: string,
  accent: string,
  hatStyle: 'angler' | 'cheer',
  step: 0 | 1,
): void {
  const bob = step === 1 ? 1 : 0;
  // Legs
  rect(ctx, 8, 24 + (step === 0 ? 0 : -1), 3, 5, PAL.ink);
  rect(ctx, 13, 24 + (step === 1 ? 0 : -1), 3, 5, PAL.ink);
  // Shoes
  rect(ctx, 7, 28, 4, 2, accent);
  rect(ctx, 13, 28, 4, 2, accent);
  // Torso / Coat
  rect(ctx, 6, 15 + bob, 12, 10, coat);
  rect(ctx, 9, 16 + bob, 6, 8, PAL.white);
  rect(ctx, 11, 17 + bob, 2, 6, accent);
  // Arms
  rect(ctx, 4, 16 + bob, 2, 6, coat);
  rect(ctx, 18, 16 + bob, 2, 6, coat);
  rect(ctx, 4, 21 + bob, 2, 2, PAL.skin);
  rect(ctx, 18, 21 + bob, 2, 2, PAL.skin);
  // Head + Hair
  rect(ctx, 6, 6 + bob, 12, 9, PAL.hair);
  rect(ctx, 7, 8 + bob, 10, 7, PAL.skin);
  // Hair bangs
  rect(ctx, 7, 7 + bob, 10, 2, PAL.hair);
  rect(ctx, 6, 9 + bob, 2, 5, PAL.hair);
  rect(ctx, 16, 9 + bob, 2, 5, PAL.hair);
  // Eyes + rosy cheeks
  rect(ctx, 9, 11 + bob, 2, 2, PAL.ink);
  rect(ctx, 13, 11 + bob, 2, 2, PAL.ink);
  rect(ctx, 8, 13 + bob, 1, 1, PAL.boriBlush);
  rect(ctx, 15, 13 + bob, 1, 1, PAL.boriBlush);

  if (hatStyle === 'angler') {
    // Wide fisherman bucket hat
    rect(ctx, 4, 5 + bob, 16, 2, accent);
    rect(ctx, 7, 2 + bob, 10, 3, accent);
    rect(ctx, 7, 4 + bob, 10, 1, PAL.anglerCoat);
  } else {
    // High ponytail + cheer ribbon bow
    rect(ctx, 17, 6 + bob, 3, 5, PAL.hair);
    rect(ctx, 8, 3 + bob, 8, 3, accent);
    rect(ctx, 11, 4 + bob, 2, 2, PAL.cheerCoat);
  }
}

function drawBoriFrame(ctx: CanvasRenderingContext2D, step: 0 | 1): void {
  const bob = step === 1 ? -1 : 0;
  // Fluffy curled tail
  rect(ctx, 2, 6 + bob, 4, 4, PAL.boriFluff);
  rect(ctx, 3, 5 + bob, 2, 2, PAL.boriCream);
  // Paws
  rect(ctx, 5, 13 + (step === 0 ? 0 : -1), 2, 3, PAL.boriCream);
  rect(ctx, 11, 13 + (step === 1 ? 0 : -1), 2, 3, PAL.boriCream);
  // Fluffy body
  rect(ctx, 4, 7 + bob, 10, 7, PAL.boriFluff);
  rect(ctx, 5, 8 + bob, 8, 5, PAL.boriCream);
  // Cute round head
  rect(ctx, 6, 4 + bob, 9, 7, PAL.boriCream);
  // Pointed Pom ears
  rect(ctx, 6, 2 + bob, 2, 3, PAL.boriEar);
  rect(ctx, 12, 2 + bob, 2, 3, PAL.boriEar);
  // Eyes, nose, blush
  rect(ctx, 9, 6 + bob, 1, 2, PAL.boriNose);
  rect(ctx, 13, 6 + bob, 1, 2, PAL.boriNose);
  rect(ctx, 11, 8 + bob, 1, 1, PAL.boriNose);
  rect(ctx, 8, 8 + bob, 1, 1, PAL.boriBlush);
  rect(ctx, 14, 8 + bob, 1, 1, PAL.boriBlush);
}

export function generateGreyboxTextures(scene: Phaser.Scene): void {
  // Arena cobblestone floor tile (32x32 with subtle 16x16 checkerboard)
  makeOutlinedTexture(
    scene,
    'arena_tile',
    32,
    32,
    (ctx) => {
      rect(ctx, 0, 0, 16, 16, PAL.tileA);
      rect(ctx, 16, 16, 16, 16, PAL.tileA);
      rect(ctx, 16, 0, 16, 16, PAL.tileB);
      rect(ctx, 0, 16, 16, 16, PAL.tileB);
      // Tiny stone corner flecks
      rect(ctx, 3, 4, 2, 1, PAL.tileAccent);
      rect(ctx, 21, 11, 2, 1, PAL.tileAccent);
      rect(ctx, 10, 24, 2, 1, PAL.tileAccent);
      rect(ctx, 26, 27, 2, 1, PAL.tileAccent);
    },
    false,
  );

  // Soft ground shadow
  makeOutlinedTexture(
    scene,
    'shadow',
    24,
    10,
    (ctx) => {
      ctx.fillStyle = 'rgba(30,26,46,0.28)';
      ctx.beginPath();
      ctx.ellipse(12, 5, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    false,
  );

  // Heroes (24x32)
  makeOutlinedTexture(scene, 'hero_angler_0', 24, 32, (c) => drawHeroFrame(c, PAL.anglerCoat, PAL.anglerHat, 'angler', 0));
  makeOutlinedTexture(scene, 'hero_angler_1', 24, 32, (c) => drawHeroFrame(c, PAL.anglerCoat, PAL.anglerHat, 'angler', 1));
  makeOutlinedTexture(scene, 'hero_cheer_0', 24, 32, (c) => drawHeroFrame(c, PAL.cheerCoat, PAL.cheerRibbon, 'cheer', 0));
  makeOutlinedTexture(scene, 'hero_cheer_1', 24, 32, (c) => drawHeroFrame(c, PAL.cheerCoat, PAL.cheerRibbon, 'cheer', 1));

  // Bori (18x18)
  makeOutlinedTexture(scene, 'bori_0', 18, 18, (c) => drawBoriFrame(c, 0));
  makeOutlinedTexture(scene, 'bori_1', 18, 18, (c) => drawBoriFrame(c, 1));

  // Bori Evolution Badges (12x12 drawn above/on Bori)
  makeOutlinedTexture(scene, 'bori_acc_guard', 12, 12, (c) => {
    rect(c, 3, 2, 6, 7, PAL.guardBlue);
    rect(c, 4, 9, 4, 1, PAL.guardBlue);
    rect(c, 5, 4, 2, 3, PAL.white);
  });
  makeOutlinedTexture(scene, 'bori_acc_hunter', 12, 12, (c) => {
    rect(c, 2, 4, 8, 4, PAL.hunterRed);
    rect(c, 5, 2, 3, 2, PAL.mascotGold);
    rect(c, 4, 6, 3, 2, PAL.mascotGold);
  });
  makeOutlinedTexture(scene, 'bori_acc_mascot', 12, 12, (c) => {
    rect(c, 2, 6, 8, 3, PAL.mascotGold);
    rect(c, 2, 3, 2, 3, PAL.mascotGold);
    rect(c, 5, 2, 2, 4, PAL.mascotGold);
    rect(c, 8, 3, 2, 3, PAL.mascotGold);
    rect(c, 5, 7, 2, 1, PAL.cheerCoat);
  });
  makeOutlinedTexture(scene, 'bori_acc_treasure', 12, 12, (c) => {
    rect(c, 3, 4, 6, 6, PAL.treasureMint);
    rect(c, 4, 2, 4, 2, PAL.mascotGold);
    rect(c, 5, 6, 2, 2, PAL.mascotGold);
  });

  // Enemies
  makeOutlinedTexture(scene, 'enemy_swarmer', 16, 16, (c) => {
    rect(c, 3, 5, 10, 8, PAL.slimePink);
    rect(c, 5, 3, 6, 2, PAL.slimePink);
    rect(c, 4, 11, 8, 2, PAL.slimeDark);
    rect(c, 5, 7, 2, 2, PAL.ink);
    rect(c, 9, 7, 2, 2, PAL.ink);
    rect(c, 5, 5, 2, 1, PAL.white);
  });

  makeOutlinedTexture(scene, 'enemy_charger', 20, 18, (c) => {
    rect(c, 3, 5, 14, 9, PAL.chargerRed);
    rect(c, 5, 3, 10, 3, PAL.chargerDark);
    rect(c, 2, 11, 16, 3, PAL.mascotGold);
    rect(c, 6, 7, 2, 2, PAL.white);
    rect(c, 12, 7, 2, 2, PAL.white);
    rect(c, 7, 8, 1, 1, PAL.ink);
    rect(c, 13, 8, 1, 1, PAL.ink);
  });

  makeOutlinedTexture(scene, 'enemy_spitter', 18, 18, (c) => {
    rect(c, 4, 4, 10, 10, PAL.spitterPurple);
    rect(c, 5, 12, 8, 2, PAL.spitterDark);
    rect(c, 6, 2, 6, 3, PAL.white); // popcorn tuft
    rect(c, 6, 7, 2, 2, PAL.mascotGold);
    rect(c, 10, 7, 2, 2, PAL.mascotGold);
    rect(c, 8, 10, 2, 2, PAL.ink);
  });

  makeOutlinedTexture(scene, 'enemy_brute', 26, 28, (c) => {
    rect(c, 4, 8, 18, 15, PAL.bruteSlate);
    rect(c, 2, 10, 3, 10, PAL.bruteDark);
    rect(c, 21, 10, 3, 10, PAL.bruteDark);
    rect(c, 6, 3, 14, 7, PAL.bruteSlate);
    rect(c, 7, 22, 4, 4, PAL.bruteDark);
    rect(c, 15, 22, 4, 4, PAL.bruteDark);
    rect(c, 9, 6, 2, 2, PAL.chargerRed);
    rect(c, 15, 6, 2, 2, PAL.chargerRed);
    rect(c, 8, 13, 10, 2, PAL.mascotGold);
  });

  makeOutlinedTexture(scene, 'enemy_gold', 18, 18, (c) => {
    rect(c, 3, 6, 12, 9, PAL.goldSlime);
    rect(c, 4, 13, 10, 2, PAL.goldDark);
    rect(c, 5, 2, 8, 4, PAL.mascotGold);
    rect(c, 6, 8, 2, 2, PAL.ink);
    rect(c, 10, 8, 2, 2, PAL.ink);
    rect(c, 5, 7, 2, 1, PAL.white);
  });

  // Mid-Boss: Runaway Carousel Knight (44x44)
  makeOutlinedTexture(scene, 'boss_carousel', 44, 44, (c) => {
    // Golden pole
    rect(c, 20, 2, 4, 40, PAL.bossCrown);
    // Horse body
    rect(c, 8, 16, 28, 16, PAL.white);
    rect(c, 10, 28, 24, 4, PAL.anglerCoat);
    // Saddle
    rect(c, 15, 14, 14, 10, PAL.cheerCoat);
    rect(c, 18, 16, 8, 6, PAL.bossCrown);
    // Armored head & horn
    rect(c, 28, 8, 11, 12, PAL.white);
    rect(c, 34, 4, 4, 5, PAL.bossCrown);
    rect(c, 33, 12, 3, 3, PAL.chargerRed);
    // Legs
    rect(c, 10, 32, 5, 8, PAL.anglerCoat);
    rect(c, 29, 32, 5, 8, PAL.anglerCoat);
  });

  // Stage Boss: Giant Cotton-Candy Golem (52x52)
  makeOutlinedTexture(scene, 'boss_cotton', 52, 52, (c) => {
    // Fluffy cloud silhouette
    rect(c, 10, 10, 32, 32, PAL.bossCotton);
    rect(c, 6, 16, 40, 20, PAL.bossCotton);
    rect(c, 14, 6, 24, 8, PAL.bossCotton);
    // Berry shading
    rect(c, 10, 34, 32, 8, PAL.bossBerry);
    rect(c, 4, 24, 6, 12, PAL.bossBerry);
    rect(c, 42, 24, 6, 12, PAL.bossBerry);
    // Golden crown
    rect(c, 16, 2, 20, 6, PAL.bossCrown);
    rect(c, 18, 4, 3, 2, PAL.bossBerry);
    rect(c, 25, 4, 3, 2, PAL.guardBlue);
    rect(c, 32, 4, 3, 2, PAL.bossBerry);
    // Fierce cute face
    rect(c, 16, 20, 5, 5, PAL.ink);
    rect(c, 31, 20, 5, 5, PAL.ink);
    rect(c, 17, 21, 2, 2, PAL.white);
    rect(c, 32, 21, 2, 2, PAL.white);
    rect(c, 22, 27, 8, 3, PAL.ink);
    rect(c, 12, 26, 4, 2, PAL.cheerCoat);
    rect(c, 36, 26, 4, 2, PAL.cheerCoat);
  });

  // Drops
  makeOutlinedTexture(scene, 'drop_coin', 10, 10, (c) => {
    rect(c, 2, 2, 6, 6, PAL.goldCoin);
    rect(c, 4, 3, 2, 4, PAL.white);
  });

  makeOutlinedTexture(scene, 'drop_xp', 9, 9, (c) => {
    rect(c, 3, 1, 3, 7, PAL.xpCyan);
    rect(c, 1, 3, 7, 3, PAL.xpCyan);
    rect(c, 3, 3, 2, 2, PAL.white);
  });

  makeOutlinedTexture(scene, 'drop_snack', 12, 10, (c) => {
    // Cute dog bone snack
    rect(c, 3, 3, 6, 4, PAL.snackPink);
    rect(c, 1, 2, 3, 6, PAL.white);
    rect(c, 8, 2, 3, 6, PAL.white);
  });

  // Projectiles
  makeOutlinedTexture(scene, 'proj_circle', 10, 10, (c) => {
    rect(c, 2, 2, 6, 6, PAL.white);
    rect(c, 3, 1, 4, 8, PAL.white);
    rect(c, 1, 3, 8, 4, PAL.white);
  });

  makeOutlinedTexture(scene, 'proj_star', 12, 12, (c) => {
    rect(c, 5, 1, 2, 10, PAL.white);
    rect(c, 1, 5, 10, 2, PAL.white);
    rect(c, 3, 3, 6, 6, PAL.mascotGold);
  });

  makeOutlinedTexture(scene, 'proj_enemy', 10, 10, (c) => {
    rect(c, 2, 2, 6, 6, PAL.chargerRed);
    rect(c, 4, 4, 2, 2, PAL.mascotGold);
  });
}
