// Minimal Markdown renderer for the research account briefs. Builds React
// elements (never raw HTML), so research text can't inject markup, and only
// http(s) links are made clickable.
import { Fragment } from 'react';

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<)\]]+|(?<![\w*])\*[^*\n]+\*(?![\w*]))/g;

function Inline({ text }) {
  const parts = text.split(INLINE);
  return parts.map((part, i) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="text-white font-semibold">{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i} className="px-1 rounded bg-white/10 text-[0.9em]">{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link) return <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className="text-neon-500 underline break-words">{link[1]}</a>;
    if (/^https?:\/\//.test(part)) {
      const url = part.replace(/[.,;:]+$/, '');
      return <Fragment key={i}><a href={url} target="_blank" rel="noopener noreferrer" className="text-neon-500 underline break-all">{url}</a>{part.slice(url.length)}</Fragment>;
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(c => c.trim());
}

export default function Markdown({ source = '' }) {
  const lines = source.replace(/\r/g, '').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { i += 1; continue; }

    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const cls = level === 1 ? 'font-fraunces text-2xl text-white mt-2 mb-3'
        : level === 2 ? 'font-fraunces text-lg text-white mt-8 mb-3 pb-1 border-b border-white/10'
        : 'font-inter text-sm font-semibold text-white mt-5 mb-2';
      const Tag = `h${Math.min(level + 1, 6)}`;
      blocks.push(<Tag key={i} className={cls}><Inline text={heading[2]} /></Tag>);
      i += 1;
      continue;
    }

    if (trimmed.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        if (!/^\|[\s:|-]+\|?$/.test(lines[i].trim())) rows.push(splitRow(lines[i]));
        i += 1;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div key={`t${i}`} className="overflow-x-auto my-4 rounded-lg border border-white/10">
          <table className="w-full text-sm">
            <thead className="bg-white/10 text-frost-500 text-xs uppercase tracking-wider">
              <tr>{head.map((c, k) => <th key={k} className="text-left px-3 py-2 align-top"><Inline text={c} /></th>)}</tr>
            </thead>
            <tbody>
              {body.map((r, k) => (
                <tr key={k} className="border-t border-white/10">
                  {r.map((c, m) => <td key={m} className="px-3 py-2 align-top"><Inline text={c} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (trimmed.startsWith('>')) {
      const paras = [[]];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const t = lines[i].trim().replace(/^>\s?/, '');
        if (t) paras[paras.length - 1].push(t); else paras.push([]);
        i += 1;
      }
      blocks.push(
        <blockquote key={`q${i}`} className="my-4 border-l-4 border-neon-500/60 bg-white/5 rounded-r-lg px-4 py-3 space-y-2">
          {paras.filter(p => p.length).map((p, k) => <p key={k}><Inline text={p.join(' ')} /></p>)}
        </blockquote>,
      );
      continue;
    }

    const listMatch = line.match(/^(\s*)([-*]|\d+\.)\s+/);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[2]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (!m) {
          // Continuation line of the previous item.
          if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) { items[items.length - 1].text += ` ${lines[i].trim()}`; i += 1; continue; }
          break;
        }
        items.push({ nested: m[1].length >= 2, text: m[3] });
        i += 1;
      }
      const List = ordered ? 'ol' : 'ul';
      blocks.push(
        <List key={`l${i}`} className={`my-3 space-y-1.5 ${ordered ? 'list-decimal' : 'list-disc'} pl-5 marker:text-frost-500`}>
          {items.map((it, k) => <li key={k} className={it.nested ? 'ml-5 list-[circle]' : ''}><Inline text={it.text} /></li>)}
        </List>,
      );
      continue;
    }

    const para = [trimmed];
    i += 1;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\||>|\s*([-*]|\d+\.)\s)/.test(lines[i])) {
      para.push(lines[i].trim());
      i += 1;
    }
    blocks.push(<p key={`p${i}`} className="my-3"><Inline text={para.join(' ')} /></p>);
  }
  return <div className="text-sm leading-relaxed text-frost-500 font-inter">{blocks}</div>;
}
