const ALLOWED_PASSPORT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PASSPORT_DIMENSION = 320;

export async function processPassportPhotoUpload(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!ALLOWED_PASSPORT_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Please upload a valid JPG, PNG, or WebP passport picture.',
    };
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    return {
      ok: false,
      error: 'Passport picture must be 5 MB or smaller.',
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error('Could not decode the selected image file.'));
      image.src = objectUrl;
    });

    const srcWidth = img.naturalWidth || img.width;
    const srcHeight = img.naturalHeight || img.height;
    if (!srcWidth || !srcHeight) {
      return { ok: false, error: 'Selected image appears to be empty.' };
    }

    const scale = Math.min(
      1,
      MAX_PASSPORT_DIMENSION / Math.max(srcWidth, srcHeight)
    );
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, error: 'Unable to process image in this browser.' };
    }

    // White passport backdrop in case PNG/WebP has transparency
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    return { ok: true, dataUrl };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to process the uploaded passport picture.',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const ALLOWED_LOGO_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);
const MAX_LOGO_DIMENSION = 256;
const MAX_LOGO_DATA_URL_LENGTH = 150000;

export async function processSchoolLogoUpload(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!ALLOWED_LOGO_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Please upload a PNG, JPG, WebP, or SVG school logo.',
    };
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    return {
      ok: false,
      error: 'School logo file must be 5 MB or smaller.',
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error('Could not read the selected logo image.'));
      image.src = objectUrl;
    });

    const srcWidth = img.naturalWidth || img.width || MAX_LOGO_DIMENSION;
    const srcHeight = img.naturalHeight || img.height || MAX_LOGO_DIMENSION;

    const scale = Math.min(1, MAX_LOGO_DIMENSION / Math.max(srcWidth, srcHeight));
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, error: 'Unable to process image in this browser.' };
    }

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    let dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      dataUrl = canvas.toDataURL('image/webp', 0.84);
    }
    if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      ctx.fillStyle = '#FFFFFF';
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    }
    if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      return {
        ok: false,
        error: 'Logo image is too detailed after compression. Please choose a simpler PNG or JPG.',
      };
    }

    return { ok: true, dataUrl };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to process the uploaded school logo.',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
