import type { BoxProps } from '@mui/material/Box';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';

type LogoSource = { url: string; srcSet?: string };
const croppedSources = new Map<string, Promise<LogoSource>>();

// CMS PNGs may contain a square transparent artboard around a wide wordmark.
// Crop the pixels, rather than enlarging the layout box and overlapping navigation.
function cropLogo(src: string, displayWidth: number): Promise<LogoSource> {
  if (!/\.png(?:[?#]|$)/i.test(src)) return Promise.resolve({ url: src });
  const key = `${src}:${displayWidth}`;
  if (!croppedSources.has(key)) {
    croppedSources.set(key, new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onerror = () => resolve({ url: src });
      image.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          const context = canvas.getContext('2d');
          if (!context) { resolve({ url: src }); return; }
          context.drawImage(image, 0, 0);
          const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
          let left = canvas.width;
          let top = canvas.height;
          let right = -1;
          let bottom = -1;
          for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
              if (data[(y * canvas.width + x) * 4 + 3] > 8) {
                left = Math.min(left, x);
                right = Math.max(right, x);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
              }
            }
          }
          if (right < left) {
            resolve({ url: src });
            return;
          }
          canvas.width = right - left + 1;
          canvas.height = bottom - top + 1;
          context.drawImage(image, left, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
          // Avoid the browser reducing a 3,889px wordmark to ~122px in one step.
          // Progressively resample with a high-quality filter, then let srcSet
          // select a prepared 1x–4x PNG for the screen's pixel density.
          const resize = (source: HTMLCanvasElement, width: number) => {
            const next = document.createElement('canvas');
            next.width = width;
            next.height = Math.max(1, Math.round(width * canvas.height / canvas.width));
            const ctx = next.getContext('2d');
            if (!ctx) throw new Error('Canvas unavailable');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(source, 0, 0, next.width, next.height);
            return next;
          };
          let working = canvas;
          const variants: { url: string; density: number }[] = [];
          for (const density of [4, 3, 2, 1]) {
            const width = Math.min(canvas.width, displayWidth * density);
            while (working.width > width * 2) working = resize(working, Math.ceil(working.width / 2));
            const variant = resize(working, width);
            variants.push({ url: variant.toDataURL('image/png'), density });
          }
          resolve({
            url: variants[3].url,
            srcSet: variants.map(({ url, density }) => `${url} ${density}x`).join(', '),
          });
        } catch {
          // Cross-origin media or unavailable canvas must still leave a usable logo.
          resolve({ url: src });
        }
      };
      image.src = src;
    }));
  }
  return croppedSources.get(key)!;
}

export function BrandImage({ src, ...props }: BoxProps<'img'> & { src: string }) {
  const displayWidth = Math.max(1, Math.round(Number(props.width) || 122));
  const [cropped, setCropped] = useState<LogoSource & { source: string }>({ source: '', url: '' });
  useEffect(() => {
    let active = true;
    cropLogo(src, displayWidth).then((result) => { if (active) setCropped({ source: src, ...result }); });
    return () => { active = false; };
  }, [src, displayWidth]);
  return <Box component="img" {...props} src={cropped.source === src ? cropped.url : src} srcSet={cropped.source === src ? cropped.srcSet : undefined} />;
}
