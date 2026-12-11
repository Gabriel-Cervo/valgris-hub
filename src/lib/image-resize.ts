/**
 * Reduz uma imagem enviada para caber no estado da campanha (que é sincronizado):
 * no máximo `maxSide` px no lado maior, em WebP (JPEG se o navegador não gerar WebP).
 * Um retrato de 480 px fica em ~25–50 kB (o estado inteiro vai a cada salvamento).
 */
export async function resizeImageToDataUrl(file: File, maxSide = 480, quality = 0.78): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('O arquivo precisa ser uma imagem.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível processar a imagem neste navegador.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const webp = canvas.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality);
}
