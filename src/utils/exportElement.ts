import { toPng } from 'html-to-image';

/**
 * Exports a DOM element as a high-DPI PNG image with exact card outline
 * (excluding any `.print-hide` action bars and preserving transparent corners).
 */
export async function downloadElementAsPng(
  element: HTMLElement | null,
  filename: string
): Promise<void> {
  if (!element) return;

  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    cacheBust: true,
    filter: (node) => {
      if (node instanceof HTMLElement && node.classList.contains('print-hide')) {
        return false;
      }
      return true;
    },
  });

  const link = document.createElement('a');
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
