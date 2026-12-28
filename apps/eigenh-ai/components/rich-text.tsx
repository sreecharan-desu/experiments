import Link from "next/link";
import { Fragment, type ReactNode } from "react";

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const token = /\*\*([\s\S]+?)\*\*|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*([^*]+)\*/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let i = 0;
  let match: RegExpExecArray | null;
  while ((match = token.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const key = `${keyPrefix}-${i++}`;
    if (match[1] !== undefined) {
      nodes.push(
        <strong key={key} className="font-medium text-primary">
          {renderInline(match[1], key)}
        </strong>,
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const href = match[3];
      const label = match[2];
      if (href.startsWith("/")) {
        nodes.push(
          <Link
            key={key}
            href={href}
            className="text-primary underline decoration-primary/20 hover:decoration-primary"
          >
            {label}
          </Link>,
        );
      } else {
        nodes.push(
          <a
            key={key}
            href={href}
            className="text-primary underline decoration-primary/20 hover:decoration-primary"
          >
            {label}
          </a>,
        );
      }
    } else if (match[4] !== undefined) {
      nodes.push(
        <code key={key} className="rounded bg-card px-1 py-0.5 font-mono text-[0.9em]">
          {match[4]}
        </code>,
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {match[5]}
        </em>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          {renderInline(line, String(i))}
        </Fragment>
      ))}
    </>
  );
}
