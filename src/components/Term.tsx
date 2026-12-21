import { ABBREVIATIONS } from '../lib/terms';

/** Shows a term with its dictionary shorthand (sb, sth) explained on hover. */
export function Term({ children }: { children: string }) {
  return children.split(/\b(sb|sth)\b/).map((part, i) =>
    part in ABBREVIATIONS ? (
      <abbr key={i} title={ABBREVIATIONS[part]}>
        {part}
      </abbr>
    ) : (
      part
    ),
  );
}
