import { INDEX_EVERY, levels, peaks, trace } from "@/lib/terrain";

// A fragment of the home map behind an inner page's header, so every page
// sits on the same ground. On a project page it's centred on that project's
// own hill. The lines draw themselves in on load and <Motion> scrolls the
// fragment slower than the page. Traced once at build time.
const lines = levels(peaks).map((l, k) => ({ d: trace(peaks, l, 14), index: (k + 1) % INDEX_EVERY === 0 }));

export function PageMap({ slug }: { slug?: string }) {
  const p = peaks.find((q) => q.slug === slug);
  // no hill of its own: open country between Veritas and Prediction Market
  const [cx, cy] = p ? [p.x, p.y] : [700, 230];
  return (
    <svg className="page-map" viewBox={`${cx - 300} ${cy - 170} 600 340`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {lines.map((l, k) => (
        <path key={k} d={l.d} pathLength={1} className={l.index ? "drawn ix" : "drawn"} style={{ "--k": k } as React.CSSProperties} />
      ))}
    </svg>
  );
}
