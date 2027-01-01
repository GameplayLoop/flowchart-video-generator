import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const appId = process.argv[2] || process.env.STEAM_APP_ID || '1145360'; // Default: Hades
const outDir = path.resolve('public/broll');
fs.mkdirSync(outDir, { recursive: true });

const manifestPath = path.join(outDir, 'manifest.json');

async function downloadFile(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buffer);
}

async function run() {
  console.log(`Fetching Steam details for app_id: ${appId}`);
  const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}`);
  const json = await res.json();
  const data = json?.[appId]?.data;

  if (!data) {
    throw new Error(`No Steam store data found for app_id ${appId}`);
  }

  // 1. Try Steam Trailer first
  const movie = data.movies?.[0];
  const videoUrl = movie?.mp4?.max || movie?.mp4?.['480'] || movie?.webm?.max || movie?.webm?.['480'];

  if (videoUrl) {
    try {
      const rawPath = path.join(outDir, 'raw.mp4');
      console.log(`Downloading trailer: ${videoUrl}`);
      await downloadFile(videoUrl, rawPath);

      const introPath = path.join(outDir, 'intro_bg.mp4');
      const outroPath = path.join(outDir, 'outro_broll.mp4');

      console.log('Trimming 0-9s blurred intro...');
      execSync(
        `ffmpeg -y -ss 6 -i "${rawPath}" -t 9 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:2,eq=brightness=-0.35:saturation=0.8" -an -c:v libx264 -pix_fmt yuv420p "${introPath}"`,
        { stdio: 'inherit' }
      );

      console.log('Trimming 9-29s crisp gameplay...');
      execSync(
        `ffmpeg -y -ss 15 -i "${rawPath}" -t 20 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -an -c:v libx264 -pix_fmt yuv420p "${outroPath}"`,
        { stdio: 'inherit' }
      );

      fs.writeFileSync(
        manifestPath,
        JSON.stringify({ mode: 'video', intro: 'broll/intro_bg.mp4', outro: 'broll/outro_broll.mp4' }, null, 2)
      );
      console.log('Prepared video B-roll successfully.');
      return;
    } catch (err) {
      console.warn(`Trailer failed (${err.message}), falling back to screenshots...`);
    }
  }

  // 2. Fallback: Multi-screenshot slideshow (up to 5 screenshots)
  const shots = (data.screenshots || []).slice(0, 5);
  if (shots.length === 0) {
    throw new Error(`No trailer or screenshots available for app_id ${appId}`);
  }

  const files = [];
  for (let i = 0; i < shots.length; i++) {
    const dest = path.join(outDir, `shot_${i}.jpg`);
    console.log(`Downloading screenshot ${i + 1}/${shots.length}...`);
    await downloadFile(shots[i].path_full, dest);
    files.push(`broll/shot_${i}.jpg`);
  }

  fs.writeFileSync(manifestPath, JSON.stringify({ mode: 'screenshots', files }, null, 2));
  console.log(`Prepared ${files.length} fallback screenshots successfully.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
