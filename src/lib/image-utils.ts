/**
 * Compresses an uploaded image file to a resized WebP data URL on the client.
 * Keeps storage lightweight for both IndexedDB (Phase 1) and future CDN/R2 uploads.
 */
export function compressImageToWebP(
  file: File,
  maxWidth: number,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen no válido."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        try {
          const webpUrl = canvas.toDataURL("image/webp", quality);
          resolve(webpUrl);
        } catch {
          resolve(canvas.toDataURL("image/png"));
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
