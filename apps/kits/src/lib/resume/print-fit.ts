const MM_TO_PX = 96 / 25.4;
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
/** Tiny safety margin so rounding never pushes content onto a 2nd page. */
const SAFETY = 0.985;
/** Ignore sub-pixel noise when deciding the page is "short". */
const FILL_THRESHOLD_PX = 4;

export const PAGE_HEIGHT_PX = A4_HEIGHT_MM * MM_TO_PX;
export const RESUME_PRINT_BODY_CLASS = "resume-print-active";
export const RESUME_PRINT_PREP_CLASS = "resume-print-prep";

function forceReflow(el: HTMLElement) {
  void el.offsetHeight;
}

function clearPageFillStyles(el: HTMLElement) {
  delete el.dataset.pageFill;
  el.style.removeProperty("--page-fill-gap");
  for (const prop of [
    "display",
    "flex-direction",
    "justify-content",
    "box-sizing",
    "min-height",
    "height",
  ]) {
    el.style.removeProperty(prop);
  }
}

/** Measure content as it will layout for print (tight line-height + print padding). */
function measurePrintNaturalHeight(el: HTMLElement): number {
  clearPageFillStyles(el);
  el.style.removeProperty("zoom");
  el.classList.add(RESUME_PRINT_PREP_CLASS);
  forceReflow(el);
  const height = el.scrollHeight;
  el.classList.remove(RESUME_PRINT_PREP_CLASS);
  return height;
}

function applyPageFill(el: HTMLElement, _naturalHeight: number) {
  // Flex space-between can only ADD space between blocks, never remove it,
  // so the page fills to the bottom without ever clipping the last section.
  el.dataset.pageFill = "true";
  el.style.removeProperty("--page-fill-gap");
  el.style.setProperty("display", "flex", "important");
  el.style.setProperty("flex-direction", "column", "important");
  el.style.setProperty("justify-content", "space-between", "important");
  el.style.setProperty("box-sizing", "border-box", "important");
  el.style.setProperty("min-height", "297mm", "important");
  el.style.setProperty("height", "297mm", "important");
}

function fitContentToPage(el: HTMLElement) {
  clearPageFillStyles(el);
  el.style.removeProperty("zoom");
  delete el.dataset.printScaled;

  const naturalHeight = measurePrintNaturalHeight(el);

  if (naturalHeight > PAGE_HEIGHT_PX) {
    const zoom = Math.min(1, (PAGE_HEIGHT_PX / naturalHeight) * SAFETY);
    el.style.setProperty("zoom", String(zoom));
    el.dataset.printScaled = "true";
    return;
  }

  if (naturalHeight < PAGE_HEIGHT_PX - FILL_THRESHOLD_PX) {
    applyPageFill(el, naturalHeight);
  }
}

export function activateResumePrint(
  contentEl: HTMLElement | null,
  containerEl: HTMLElement | null,
  scaleWrapEl?: HTMLElement | null
) {
  document.body.classList.add(RESUME_PRINT_BODY_CLASS);
  if (containerEl) {
    containerEl.style.removeProperty("transform");
  }
  if (scaleWrapEl) {
    scaleWrapEl.style.removeProperty("width");
    scaleWrapEl.style.removeProperty("height");
  }
  if (contentEl) {
    fitContentToPage(contentEl);
  }
}

export function deactivateResumePrint(
  contentEl: HTMLElement | null,
  containerEl: HTMLElement | null,
  scaleWrapEl?: HTMLElement | null,
  previewScale = 1
) {
  document.body.classList.remove(RESUME_PRINT_BODY_CLASS);
  clearPrintFit(contentEl, containerEl);
  if (containerEl) {
    containerEl.style.transform = `scale(${previewScale})`;
  }
  if (scaleWrapEl) {
    scaleWrapEl.style.width = `${A4_WIDTH_MM * MM_TO_PX * previewScale}px`;
    scaleWrapEl.style.height = `${A4_HEIGHT_MM * MM_TO_PX * previewScale}px`;
  }
  if (contentEl) {
    preparePreviewFit(contentEl);
  }
}

export function preparePrintFit(
  contentEl: HTMLElement | null,
  _containerEl?: HTMLElement | null
) {
  if (!contentEl) return;
  if (!document.body.classList.contains(RESUME_PRINT_BODY_CLASS)) return;
  fitContentToPage(contentEl);
}

export function preparePreviewFit(contentEl: HTMLElement | null) {
  if (!contentEl) return;
  if (document.body.classList.contains(RESUME_PRINT_BODY_CLASS)) return;

  contentEl.style.removeProperty("zoom");
  delete contentEl.dataset.printScaled;

  const naturalHeight = measurePrintNaturalHeight(contentEl);

  if (naturalHeight < PAGE_HEIGHT_PX - FILL_THRESHOLD_PX) {
    applyPageFill(contentEl, naturalHeight);
  } else {
    clearPageFillStyles(contentEl);
  }
}

export function clearPreviewFit(contentEl: HTMLElement | null) {
  if (!contentEl) return;
  clearPageFillStyles(contentEl);
}

export function clearPrintFit(
  contentEl: HTMLElement | null,
  containerEl: HTMLElement | null
) {
  if (contentEl) {
    contentEl.style.removeProperty("zoom");
    contentEl.classList.remove(RESUME_PRINT_PREP_CLASS);
    clearPageFillStyles(contentEl);
    delete contentEl.dataset.printScaled;
  }
  if (containerEl) {
    containerEl.style.removeProperty("height");
    containerEl.style.removeProperty("overflow");
  }
}
