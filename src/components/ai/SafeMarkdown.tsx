import { ReactNode } from 'react';
import { isSafeWebUrl } from '../../lib/aiApi';

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  // Matches **bold**, `code`, or [label](url)
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${partIdx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key}
          className="font-mono text-[0.85em] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0b1117] text-emerald-700 dark:text-emerald-300"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (linkMatch && isSafeWebUrl(linkMatch[2])) {
        tokens.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 dark:text-emerald-400 underline underline-offset-2 hover:opacity-80"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        tokens.push(linkMatch ? linkMatch[1] : token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function SafeMarkdown({ content }: { content: string }) {
  const blocks: ReactNode[] = [];
  const segments = content.split(/```/);

  segments.forEach((segment, segIdx) => {
    if (segIdx % 2 === 1) {
      // Code block
      const firstNewline = segment.indexOf('\n');
      const code = firstNewline >= 0 ? segment.slice(firstNewline + 1) : segment;
      blocks.push(
        <pre
          key={`code-${segIdx}`}
          className="my-3 rounded-xl bg-slate-950 text-slate-100 p-4 overflow-x-auto text-xs font-mono leading-relaxed border border-slate-800"
        >
          <code>{code.replace(/\n$/, '')}</code>
        </pre>,
      );
      return;
    }

    const lines = segment.split('\n');
    let listItems: string[] = [];
    let ordered = false;

    const flushList = (keySuffix: string) => {
      if (listItems.length === 0) return;
      const ListTag = ordered ? 'ol' : 'ul';
      blocks.push(
        <ListTag
          key={`list-${segIdx}-${keySuffix}`}
          className={`my-2 space-y-1.5 pl-5 text-sm leading-relaxed ${
            ordered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item, `li-${segIdx}-${keySuffix}-${idx}`)}</li>
          ))}
        </ListTag>,
      );
      listItems = [];
    };

    lines.forEach((rawLine, lineIdx) => {
      const line = rawLine.trim();
      if (!line) {
        flushList(`${lineIdx}`);
        return;
      }

      const ulMatch = /^[-*]\s+(.+)$/.exec(line);
      const olMatch = /^\d+\.\s+(.+)$/.exec(line);
      if (ulMatch) {
        if (ordered && listItems.length > 0) flushList(`switch-${lineIdx}`);
        ordered = false;
        listItems.push(ulMatch[1]);
        return;
      }
      if (olMatch) {
        if (!ordered && listItems.length > 0) flushList(`switch-${lineIdx}`);
        ordered = true;
        listItems.push(olMatch[1]);
        return;
      }

      flushList(`pre-${lineIdx}`);

      const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
      if (headingMatch) {
        const level = headingMatch[1].length;
        blocks.push(
          <p
            key={`h-${segIdx}-${lineIdx}`}
            className={`font-display font-bold text-slate-900 dark:text-white mt-3 mb-1 ${
              level === 1 ? 'text-lg' : level === 2 ? 'text-base' : 'text-sm'
            }`}
          >
            {renderInline(headingMatch[2], `ht-${segIdx}-${lineIdx}`)}
          </p>,
        );
        return;
      }

      blocks.push(
        <p key={`p-${segIdx}-${lineIdx}`} className="text-sm leading-relaxed my-1.5">
          {renderInline(line, `pt-${segIdx}-${lineIdx}`)}
        </p>,
      );
    });

    flushList('end');
  });

  return <div className="space-y-0.5 text-slate-700 dark:text-slate-200">{blocks}</div>;
}
