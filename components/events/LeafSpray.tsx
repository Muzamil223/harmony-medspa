/** Botanical corner spray, echoing the event flyer. Decorative only. */
const LEAVES: [x: number, y: number, angle: number, scale: number, tone: number][] = [
  [292, 30, 200, 1.25, 0], [250, 48, 150, 1.1, 1], [238, 78, 215, 1.2, 2], [196, 84, 142, 1, 0],
  [182, 118, 218, 1.08, 1], [146, 118, 138, .88, 2], [128, 152, 222, .92, 0], [96, 150, 140, .72, 1], [74, 182, 200, .7, 2],
];
const TONES = ["#4c8a2b", "#7fb547", "#b5d68a"];

export default function LeafSpray({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 240" aria-hidden="true" focusable="false">
      <path d="M320 12C240 50 150 100 62 196" fill="none" stroke="#5d9a38" strokeWidth="2.5" strokeLinecap="round" />
      {LEAVES.map(([x, y, angle, scale, tone]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
          <path d="M0 0C14-25 48-29 76-4 50 17 16 18 0 0Z" fill={TONES[tone]} />
          <path d="M2 0C26-5 48-6 72-4" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  );
}
