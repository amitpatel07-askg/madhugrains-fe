import React from 'react';
import { Link } from 'react-router-dom';

// Article text supports two marks only: **bold** and [link text](/path). Links to our own pages use the router.
const TOKEN = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export default function RichText({ text }) {
  const out = [];
  let last = 0;
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={m.index}>{m[1]}</strong>);
    else if (m[3].startsWith('/')) out.push(<Link key={m.index} to={m[3]}>{m[2]}</Link>);
    else out.push(<a key={m.index} href={m[3]} target="_blank" rel="noopener noreferrer">{m[2]}</a>);
    last = TOKEN.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

// Plain text for search snippets and schema.org (marks removed).
export const plain = (text) => text.replace(TOKEN, (_, b, l) => b || l);
