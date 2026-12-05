import QRCode from 'qrcode';

export const PUBLIC_SHARED_APP_URL =
  'https://ais-pre-6wsvkrbdvlcatiwrtt2ukp-1022038613384.asia-east1.run.app';

export function resolveWebsiteUrls(): {
  publicUrl: string;
  currentUrl: string;
  hasSeparateCurrentUrl: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      publicUrl: PUBLIC_SHARED_APP_URL,
      currentUrl: PUBLIC_SHARED_APP_URL,
      hasSeparateCurrentUrl: false,
    };
  }

  const origin = window.location.origin;
  const isLocal = origin.includes('localhost') || origin.includes('127.0.0.1');
  const isAiStudioDev = origin.includes('ais-dev-');

  const publicUrl = isAiStudioDev
    ? origin.replace('ais-dev-', 'ais-pre-')
    : isLocal
    ? PUBLIC_SHARED_APP_URL
    : origin;

  return {
    publicUrl,
    currentUrl: isLocal ? PUBLIC_SHARED_APP_URL : origin,
    hasSeparateCurrentUrl: !isLocal && origin !== publicUrl,
  };
}

export async function generateWebsiteQrDataUrl(
  url: string,
  width = 560
): Promise<string> {
  return QRCode.toDataURL(url, {
    width,
    margin: 3,
    color: {
      dark: '#111111',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'H',
  });
}

export async function downloadWebsiteQrPng(url: string): Promise<void> {
  const qrSize = 760;
  const rawQrUrl = await generateWebsiteQrDataUrl(url, qrSize);

  let downloadHref = rawQrUrl;

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('QR image load failed'));
      img.src = rawQrUrl;
    });

    const canvas = document.createElement('canvas');
    const cardWidth = 920;
    const cardHeight = 1080;
    canvas.width = cardWidth;
    canvas.height = cardHeight;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = '#F7F1E9';
      ctx.fillRect(0, 0, cardWidth, cardHeight);

      ctx.strokeStyle = '#D6C2A0';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, cardWidth - 48, cardHeight - 48);

      const platePadding = 80;
      const plateSize = cardWidth - platePadding * 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(platePadding, 80, plateSize, plateSize);

      ctx.drawImage(img, platePadding, 80, plateSize, plateSize);

      ctx.fillStyle = '#111111';
      ctx.textAlign = 'center';
      ctx.font = '500 44px Georgia, "Times New Roman", serif';
      ctx.fillText('E Y E F Y', cardWidth / 2, 920);

      ctx.fillStyle = '#777067';
      ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText('SCAN WITH YOUR PHONE CAMERA TO VISIT', cardWidth / 2, 972);

      downloadHref = canvas.toDataURL('image/png');
    }
  } catch {
    downloadHref = rawQrUrl;
  }

  const link = document.createElement('a');
  link.href = downloadHref;
  link.download = 'eyefy-website-qr.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
