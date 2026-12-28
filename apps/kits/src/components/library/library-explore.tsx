"use client";

import type { CSSProperties } from "react";
import type { LibraryFile } from "@/lib/library";
import {
  countFilesInFolder,
  findFirstFileInTree,
  findOsFolder,
  OS_SECTIONS,
} from "@/components/library/library-os-sections";
import { cn } from "@/lib/utils";

type LibraryOsNavProps = {
  tree: LibraryFile[];
  activePath: string | null;
  onJump: (folderPath: string, filePath: string | null) => void;
};

export function LibraryOsNav({ tree, activePath, onJump }: LibraryOsNavProps) {
  return (
    <div className="library-os-nav">
      <p className="library-os-nav-label">Inside this kit</p>
      <div className="library-os-nav-grid">
        {OS_SECTIONS.map((section) => {
          const folder = findOsFolder(tree, section.name);
          if (!folder) return null;

          const firstFile = findFirstFileInTree(folder.children ?? []);
          const fileCount = countFilesInFolder(folder);
          const isActive =
            activePath === folder.path ||
            activePath?.startsWith(`${folder.path}/`) ||
            false;

          return (
            <button
              key={section.name}
              type="button"
              onClick={() => onJump(folder.path, firstFile)}
              className={cn(
                "library-os-chip",
                isActive && "library-os-chip--active"
              )}
              style={{ "--os-accent": section.accent } as CSSProperties}
            >
              <span className="library-os-chip-name">{section.name}</span>
              <span className="library-os-chip-meta">
                {fileCount} templates
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

type LibraryWelcomeCardsProps = {
  tree: LibraryFile[];
  onJump: (folderPath: string, filePath: string | null) => void;
};

export function LibraryWelcomeCards({ tree, onJump }: LibraryWelcomeCardsProps) {
  return (
    <div className="library-welcome-cards">
      <p className="library-welcome-cards-label">Pick an OS to explore</p>
      <div className="library-welcome-cards-grid">
        {OS_SECTIONS.map((section) => {
          const folder = findOsFolder(tree, section.name);
          if (!folder) return null;

          const firstFile = findFirstFileInTree(folder.children ?? []);
          const fileCount = countFilesInFolder(folder);

          return (
            <button
              key={section.name}
              type="button"
              onClick={() => onJump(folder.path, firstFile)}
              className="library-welcome-card"
              style={{ "--os-accent": section.accent } as CSSProperties}
            >
              <span className="library-welcome-card-name">{section.name}</span>
              <span className="library-welcome-card-tagline">
                {section.tagline}
              </span>
              <span className="library-welcome-card-cta">
                {fileCount} templates →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
