export type PreviewFocusTransform = {
  scale: number;
  x: number;
  y: number;
};

export const PREVIEW_FOCUS_IDLE: PreviewFocusTransform = {
  scale: 1,
  x: 0,
  y: 0,
};

/** Gentle zoom — noticeable but never dramatic. */
const FOCUS_SCALE = 1.1;
/** Move partway toward center so the page still feels grounded. */
const PAN_STRENGTH = 0.38;

export function computePreviewFocusTransform(
  panel: HTMLElement | null,
  anchor: HTMLElement | null
): PreviewFocusTransform {
  if (!panel || !anchor) return PREVIEW_FOCUS_IDLE;

  const panelRect = panel.getBoundingClientRect();
  const anchorRect = anchor.getBoundingClientRect();

  const anchorCx = anchorRect.left + anchorRect.width / 2;
  const anchorCy = anchorRect.top + anchorRect.height / 2;
  const panelCx = panelRect.left + panelRect.width / 2;
  const panelCy = panelRect.top + panelRect.height / 2;

  return {
    scale: FOCUS_SCALE,
    x: (panelCx - anchorCx) * PAN_STRENGTH,
    y: (panelCy - anchorCy) * PAN_STRENGTH,
  };
}

export function findResumeAnchor(
  resume: HTMLElement | null,
  anchorId: string | null
): HTMLElement | null {
  if (!resume || !anchorId) return null;
  return resume.querySelector<HTMLElement>(
    `[data-resume-anchor="${anchorId}"]`
  );
}
