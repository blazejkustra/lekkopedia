function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function termPattern(term: string) {
  const words = term.trim().split(/\s+/).filter((word) => word.length > 1).map(escapeRegExp);
  if (words.length === 0) {
    return null;
  }
  return new RegExp(`(${words.join("|")})`, "giu");
}

export function Highlight({ text, term }: { text: string; term: string }) {
  const pattern = termPattern(term);
  if (!pattern) {
    return <>{text}</>;
  }
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) => (index % 2 === 1 ? <mark key={index}>{part}</mark> : part))}
    </>
  );
}
