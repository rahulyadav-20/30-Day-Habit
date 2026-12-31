// Turns the simple writing format of the blog into page elements. No HTML from the text is ever run.
const bold = (text: string) => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

export function Article({ body }: { body: string }) {
  const blocks = body.replace(/\r/g, '').replace(/^(## .*)$/gm, '\n$1\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="article">{blocks.map((block, i) => {
      if (block.startsWith('## ')) return <h2 key={i}>{block.slice(3)}</h2>;
      const rows = block.split('\n');
      if (rows.every((r) => r.startsWith('- '))) return <ul key={i}>{rows.map((r, n) => <li key={n}>{bold(r.slice(2))}</li>)}</ul>;
      return <p key={i}>{bold(block)}</p>;
    })}</div>
  );
}
