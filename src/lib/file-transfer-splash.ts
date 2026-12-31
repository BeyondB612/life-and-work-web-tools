import type { Metadata } from 'next';

export const FILE_TRANSFER_BG_COLOR = '#090d16';
export const FILE_TRANSFER_APPLE_TOUCH_ICON_URL = '/temp-file-transfer/icons/apple-touch-icon.png';

export interface IosSplashDevice {
  /** Shorter CSS viewport dimension in px (iOS device-width) */
  width: number;
  /** Longer CSS viewport dimension in px (iOS device-height) */
  height: number;
  /** Device pixel ratio (-webkit-device-pixel-ratio) */
  dpr: 2 | 3;
  label: string;
}

export interface IosSplashSpec {
  width: number;
  height: number;
  dpr: 2 | 3;
  pixelWidth: number;
  pixelHeight: number;
  orientation: 'portrait' | 'landscape';
  fileName: string;
  url: string;
  media: string;
}

/**
 * Logical iOS device dimensions (CSS px) and DPRs for all active iPhones & iPads
 * (including Display Zoom and iPhone 16/17/Air & iPad Pro M4 families).
 * iOS Safari requires each PNG's physical pixels to match device-width * dpr by
 * device-height * dpr (swapped for landscape) with an exact media query.
 */
export const FILE_TRANSFER_SPLASH_DEVICES: readonly IosSplashDevice[] = [
  // iPhones
  { width: 320, height: 568, dpr: 2, label: 'iPhone SE (1st gen)' },
  { width: 320, height: 693, dpr: 3, label: 'iPhone 6.1-inch (Display Zoom)' },
  { width: 375, height: 667, dpr: 2, label: 'iPhone SE (2nd/3rd gen), 8, 7, 6s' },
  { width: 414, height: 736, dpr: 3, label: 'iPhone 8 Plus, 7 Plus, 6s Plus' },
  { width: 375, height: 812, dpr: 3, label: 'iPhone X, XS, 11 Pro, 12/13 mini' },
  { width: 414, height: 896, dpr: 2, label: 'iPhone XR, 11' },
  { width: 414, height: 896, dpr: 3, label: 'iPhone XS Max, 11 Pro Max' },
  { width: 390, height: 844, dpr: 3, label: 'iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e' },
  { width: 428, height: 926, dpr: 3, label: 'iPhone 12/13 Pro Max, 14 Plus' },
  { width: 393, height: 852, dpr: 3, label: 'iPhone 14 Pro, 15, 15 Pro, 16' },
  { width: 430, height: 932, dpr: 3, label: 'iPhone 14/15 Pro Max, 15/16 Plus' },
  { width: 402, height: 874, dpr: 3, label: 'iPhone 16 Pro, 17, 17 Pro' },
  { width: 420, height: 912, dpr: 3, label: 'iPhone Air' },
  { width: 440, height: 956, dpr: 3, label: 'iPhone 16 Pro Max, 17 Pro Max' },
  // iPads
  { width: 768, height: 1024, dpr: 2, label: 'iPad 9.7-inch, iPad mini (5th gen)' },
  { width: 744, height: 1133, dpr: 2, label: 'iPad mini (6th/7th gen)' },
  { width: 810, height: 1080, dpr: 2, label: 'iPad 10.2-inch' },
  { width: 834, height: 1112, dpr: 2, label: 'iPad Air 10.5-inch' },
  { width: 820, height: 1180, dpr: 2, label: 'iPad 10th/11th gen, iPad Air 10.9/11-inch' },
  { width: 834, height: 1194, dpr: 2, label: 'iPad Pro 11-inch (M1/M2)' },
  { width: 834, height: 1210, dpr: 2, label: 'iPad Pro 11-inch (M4)' },
  { width: 1024, height: 1366, dpr: 2, label: 'iPad Pro 12.9-inch, iPad Air 13-inch' },
  { width: 1032, height: 1376, dpr: 2, label: 'iPad Pro 13-inch (M4)' },
];

export const FILE_TRANSFER_SPLASH_SPECS: readonly IosSplashSpec[] =
  FILE_TRANSFER_SPLASH_DEVICES.flatMap((device) => {
    const portraitWidth = device.width * device.dpr;
    const portraitHeight = device.height * device.dpr;
    const orientations: Array<'portrait' | 'landscape'> = ['portrait', 'landscape'];

    return orientations.map((orientation) => {
      const pixelWidth = orientation === 'portrait' ? portraitWidth : portraitHeight;
      const pixelHeight = orientation === 'portrait' ? portraitHeight : portraitWidth;
      const fileName = `apple-splash-${pixelWidth}-${pixelHeight}.png`;

      return {
        width: device.width,
        height: device.height,
        dpr: device.dpr,
        pixelWidth,
        pixelHeight,
        orientation,
        fileName,
        url: `/temp-file-transfer/splash/${fileName}`,
        media: `screen and (device-width: ${device.width}px) and (device-height: ${device.height}px) and (-webkit-device-pixel-ratio: ${device.dpr}) and (orientation: ${orientation})`,
      };
    });
  });

export const FILE_TRANSFER_APPLE_STARTUP_IMAGES = FILE_TRANSFER_SPLASH_SPECS.map(
  ({ url, media }) => ({ url, media })
);

export function withFileTransferIosPwaMetadata(base: Metadata, title = 'File Transfer'): Metadata {
  const baseIcons =
    base.icons && typeof base.icons === 'object' && !Array.isArray(base.icons) ? base.icons : {};
  const mergedOther: Record<string, string | number | Array<string | number>> = {};
  if (base.other && typeof base.other === 'object') {
    for (const [key, value] of Object.entries(base.other)) {
      if (value !== undefined) {
        mergedOther[key] = value;
      }
    }
  }
  // Next.js 15's appleWebApp.capable only outputs mobile-web-app-capable;
  // iOS Safari also checks apple-mobile-web-app-capable for startup images.
  mergedOther['apple-mobile-web-app-capable'] = 'yes';

  return {
    ...base,
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title,
      startupImage: FILE_TRANSFER_APPLE_STARTUP_IMAGES,
    },
    icons: {
      ...baseIcons,
      apple: [
        {
          url: FILE_TRANSFER_APPLE_TOUCH_ICON_URL,
          sizes: '180x180',
          type: 'image/png',
        },
      ],
    },
    other: mergedOther,
  };
}
