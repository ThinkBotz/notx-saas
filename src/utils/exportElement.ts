import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const TRANSPARENT_PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const EXPORT_FILTER = (node: HTMLElement) => {
  if (node instanceof HTMLElement && node.classList.contains('print-hide')) {
    return false;
  }
  return true;
};

async function saveBlobSmart(blob: Blob, filename: string, mimeType: string): Promise<void> {
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  // On iOS Safari / Android Chrome / Installed PWAs, native Share Sheet saves cleanly to Photos / Files
  if (isMobile && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      // Fall through to object URL download if share fails
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Exports a DOM element as a high-DPI PNG image with exact card outline
 * (excluding `.print-hide` action bars and preserving transparent corners).
 */
export async function downloadElementAsPng(
  element: HTMLElement | null,
  filename: string
): Promise<void> {
  if (!element) return;

  const finalName = filename.endsWith('.png') ? filename : `${filename}.png`;
  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    cacheBust: true,
    imagePlaceholder: TRANSPARENT_PIXEL,
    filter: EXPORT_FILTER,
  });

  const res = await fetch(dataUrl);
  const blob = await res.blob();
  await saveBlobSmart(blob, finalName, 'image/png');
}

/**
 * Exports a DOM element as an exact-dimension borderless PDF file
 * that works reliably across Android, iPhone (Safari + Installed PWA), and Desktop.
 */
export async function downloadElementAsPdf(
  element: HTMLElement | null,
  filename: string
): Promise<void> {
  if (!element) return;

  const finalName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const rect = element.getBoundingClientRect();
  const width = Math.max(Math.round(rect.width), 300);
  const height = Math.max(Math.round(rect.height), 200);

  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    cacheBust: true,
    imagePlaceholder: TRANSPARENT_PIXEL,
    filter: EXPORT_FILTER,
  });

  const pdf = new jsPDF({
    orientation: width >= height ? 'landscape' : 'portrait',
    unit: 'px',
    format: [width, height],
    hotfixes: ['px_scaling'],
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);
  const pdfBlob = pdf.output('blob');
  await saveBlobSmart(pdfBlob, finalName, 'application/pdf');
}
