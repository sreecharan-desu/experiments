"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  computePreviewFocusTransform,
  findResumeAnchor,
  PREVIEW_FOCUS_IDLE,
  type PreviewFocusTransform,
} from "@/lib/resume/preview-focus";

export function useResumePreviewFocus({
  enabled,
  previewScale,
  resumeRevision,
}: {
  enabled: boolean;
  previewScale: number;
  resumeRevision?: unknown;
}) {
  const [focusedAnchor, setFocusedAnchor] = useState<string | null>(null);
  const [transform, setTransform] = useState<PreviewFocusTransform>(
    PREVIEW_FOCUS_IDLE
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<HTMLDivElement>(null);
  const highlightedRef = useRef<HTMLElement | null>(null);

  const clearHighlight = useCallback(() => {
    highlightedRef.current?.classList.remove("resume-anchor--focused");
    highlightedRef.current = null;
  }, []);

  const updateTransform = useCallback(() => {
    if (!enabled || !focusedAnchor) {
      clearHighlight();
      setTransform(PREVIEW_FOCUS_IDLE);
      return;
    }

    const anchorEl = findResumeAnchor(resumeRef.current, focusedAnchor);
    if (!anchorEl) {
      clearHighlight();
      setTransform(PREVIEW_FOCUS_IDLE);
      return;
    }

    if (highlightedRef.current !== anchorEl) {
      clearHighlight();
      anchorEl.classList.add("resume-anchor--focused");
      highlightedRef.current = anchorEl;
    }

    setTransform(
      computePreviewFocusTransform(panelRef.current, anchorEl)
    );
  }, [clearHighlight, enabled, focusedAnchor]);

  useLayoutEffect(() => {
    updateTransform();
  }, [updateTransform, previewScale, resumeRevision]);

  useEffect(() => {
    if (!enabled) {
      clearHighlight();
      setTransform(PREVIEW_FOCUS_IDLE);
      return;
    }

    const panel = panelRef.current;
    if (!panel) return;

    const onResize = () => updateTransform();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [clearHighlight, enabled, updateTransform]);

  useEffect(() => () => clearHighlight(), [clearHighlight]);

  const handleEditorFocus = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      if (!enabled) return;
      const target = event.target as HTMLElement;
      const anchor = target
        .closest<HTMLElement>("[data-preview-anchor]")
        ?.getAttribute("data-preview-anchor");
      if (anchor) setFocusedAnchor(anchor);
    },
    [enabled]
  );

  const handleEditorBlur = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      const related = event.relatedTarget as Node | null;
      const container = event.currentTarget;
      if (related && container.contains(related)) return;
      setFocusedAnchor(null);
    },
    []
  );

  const resetFocus = useCallback(() => {
    setFocusedAnchor(null);
    clearHighlight();
    setTransform(PREVIEW_FOCUS_IDLE);
  }, [clearHighlight]);

  return {
    focusedAnchor,
    transform,
    panelRef,
    resumeRef,
    handleEditorFocus,
    handleEditorBlur,
    resetFocus,
  };
}
