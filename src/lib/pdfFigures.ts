import type { Figure, PdfPageData } from "./pdfParse";

/**
 * Finds diagrams, graphs, tables and pictures on each PDF page and crops them out as images.
 *
 * How: render the page, paint every known text box white, and look at what ink is left. Real figures leave
 * a tall block of ink; text, fraction bars and underlines leave only thin slivers. Each block is cropped
 * (together with the short labels around it, like axis ticks) and handed back with its position, so the
 * parser can attach it to the right question.
 */

const SCALE = 2; // render scale: 2x keeps thin lines readable
const INK_LUMA = 225; // pixel darker than this counts as ink
const MIN_ROW_INK = 3; // a row needs this many ink pixels (outside text) to count
const MAX_GAP = 14; // rows of whitespace allowed inside one figure
const MIN_HEIGHT = 26; // px at SCALE (13pt); shorter ink is a rule/bar, not a figure
const MIN_WIDTH = 40;
const MIN_INK_TOTAL = 150;
const PAGE_MARGIN = 0.05; // ignore page borders and header/footer strips
const MAX_PAGE_SHARE = 0.65; // bigger than this = scanned page or background, not a figure
const MAX_STORED_WIDTH = 900;
const MAX_THUMB_SIDE = 560;

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function crop(src: HTMLCanvasElement, x: number, y: number, w: number, h: number, maxSide: number, quality: number, maxWidth = Infinity) {
  const k = Math.min(1, maxSide / Math.max(w, h), maxWidth / w);
  const out = makeCanvas(w * k, h * k);
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(src, x, y, w, h, 0, 0, out.width, out.height);
  const url = out.toDataURL("image/jpeg", quality);
  out.width = 0; // release memory
  return url;
}

export async function detectFigures(doc: any, pages: PdfPageData[]): Promise<Figure[]> {
  const figures: Figure[] = [];

  for (const info of pages) {
    // Almost no text = probably a scan; the whole page would look like one big "figure".
    if (info.boxes.length < 5) continue;

    const page = await doc.getPage(info.page);
    const viewport = page.getViewport({ scale: SCALE });
    const W = Math.round(viewport.width);
    const H = Math.round(viewport.height);

    const canvas = makeCanvas(W, H);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    await page.render({ canvasContext: ctx, viewport }).promise;

    // Text boxes in pixel space
    const textPx = info.boxes.map((b) => {
      const [x1, y1] = viewport.convertToViewportPoint(b.x, b.y - b.h * 0.3);
      const [x2, y2] = viewport.convertToViewportPoint(b.x + b.w, b.y + b.h * 1.0);
      return { x: Math.min(x1, x2) - 2, y: Math.min(y1, y2) - 2, w: Math.abs(x2 - x1) + 4, h: Math.abs(y2 - y1) + 4 };
    });

    // Copy of the page with all text blanked out
    const mask = makeCanvas(W, H);
    const mctx = mask.getContext("2d", { willReadFrequently: true })!;
    mctx.drawImage(canvas, 0, 0);
    mctx.fillStyle = "#fff";
    for (const t of textPx) mctx.fillRect(t.x, t.y, t.w, t.h);
    const { data } = mctx.getImageData(0, 0, W, H);
    mask.width = 0;

    const mx = Math.round(W * PAGE_MARGIN);
    const my = Math.round(H * PAGE_MARGIN);

    // Ink per row
    const rowInk = new Uint32Array(H);
    for (let y = my; y < H - my; y++) {
      let n = 0;
      for (let x = mx; x < W - mx; x++) {
        const i = (y * W + x) * 4;
        // luma, cheap integer approximation
        if ((data[i] * 3 + data[i + 1] * 4 + data[i + 2]) >> 3 < INK_LUMA) n++;
      }
      rowInk[y] = n;
    }

    // Group inky rows into runs, bridging small gaps
    const runs: { y0: number; y1: number }[] = [];
    let cur: { y0: number; y1: number } | null = null;
    for (let y = my; y < H - my; y++) {
      if (rowInk[y] >= MIN_ROW_INK) {
        if (cur && y - cur.y1 <= MAX_GAP) cur.y1 = y;
        else {
          if (cur) runs.push(cur);
          cur = { y0: y, y1: y };
        }
      }
    }
    if (cur) runs.push(cur);

    for (const run of runs) {
      const height = run.y1 - run.y0 + 1;
      if (height < MIN_HEIGHT) continue;

      // Horizontal extent + total ink inside the run
      let left = W;
      let right = 0;
      let total = 0;
      for (let y = run.y0; y <= run.y1; y++) {
        for (let x = mx; x < W - mx; x++) {
          const i = (y * W + x) * 4;
          if ((data[i] * 3 + data[i + 1] * 4 + data[i + 2]) >> 3 < INK_LUMA) {
            total++;
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
      let width = right - left + 1;
      if (width < MIN_WIDTH || total < MIN_INK_TOTAL) continue;
      if ((width * height) / (W * H) > MAX_PAGE_SHARE) continue;

      // Pull in the short text labels that sit on/around the drawing (axis ticks, node names, option letters)
      let bx0 = left;
      let bx1 = right;
      let by0 = run.y0;
      let by1 = run.y1;
      const M = 8;
      for (const t of textPx) {
        if (t.w > W * 0.25) continue; // a full text line is body text, not a label
        const overlaps = t.x + t.w >= left - M && t.x <= right + M && t.y + t.h >= run.y0 - M && t.y <= run.y1 + M;
        if (!overlaps) continue;
        bx0 = Math.min(bx0, t.x);
        bx1 = Math.max(bx1, t.x + t.w);
        by0 = Math.min(by0, t.y);
        by1 = Math.max(by1, t.y + t.h);
      }

      const PAD = 6;
      const cx = Math.max(0, Math.floor(bx0 - PAD));
      const cy = Math.max(0, Math.floor(by0 - PAD));
      const cw = Math.min(W - cx, Math.ceil(bx1 - bx0 + PAD * 2));
      const ch = Math.min(H - cy, Math.ceil(by1 - by0 + PAD * 2));

      const [pl, pt] = viewport.convertToPdfPoint(cx, cy);
      const [pr, pb] = viewport.convertToPdfPoint(cx + cw, cy + ch);

      figures.push({
        page: info.page,
        left: Math.min(pl, pr),
        right: Math.max(pl, pr),
        top: Math.max(pt, pb),
        bottom: Math.min(pt, pb),
        dataUrl: crop(canvas, cx, cy, cw, ch, Infinity, 0.88, MAX_STORED_WIDTH),
        thumbUrl: crop(canvas, cx, cy, cw, ch, MAX_THUMB_SIDE, 0.6),
      });
    }

    canvas.width = 0;
    page.cleanup?.();
  }

  return figures;
}
