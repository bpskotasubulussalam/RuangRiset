import { Fragment, type ReactNode } from 'react';

function inline(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    const key = `${keyBase}-${i}`;
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={key} className="font-semibold text-ink">{p.slice(2, -2)}</strong>;
    if (p.startsWith('*') && p.endsWith('*')) return <em key={key}>{p.slice(1, -1)}</em>;
    if (p.startsWith('`') && p.endsWith('`')) return <code key={key} className="rounded bg-surface2 px-1.5 py-0.5 text-[0.9em] text-brand-700 dark:text-brand-300">{p.slice(1, -1)}</code>;
    return <Fragment key={key}>{p}</Fragment>;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/);
  return (
    <div className="lesson-content space-y-3 leading-relaxed text-[0.975rem] text-ink/90">
      {blocks.map((block, bi) => {
        const lines = block.split('\n');
        if (lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={bi} className="space-y-1.5 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2.5">
                  <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>{inline(l.slice(2), `${bi}-${li}`)}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\.\s/.test(l))) {
          return (
            <ol key={bi} className="space-y-1.5 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[0.7rem] font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-300">{li + 1}</span>
                  <span>{inline(l.replace(/^\d+\.\s/, ''), `${bi}-${li}`)}</span>
                </li>
              ))}
            </ol>
          );
        }
        return <p key={bi}>{inline(block.replace(/\n/g, ' '), `p${bi}`)}</p>;
      })}
    </div>
  );
}