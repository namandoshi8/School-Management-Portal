import { clock, type Track } from "@/lib/day";

const CENTER = 320;
const OUTER = 272;
const INNER = 130;

/** The day as a dial: one ring per track, a gap at the bottom for the names. */
function OrbitDial({
  tracks,
  from,
  to,
  now,
  caption,
}: {
  tracks: Track[];
  from: number;
  to: number;
  now: number;
  caption: string;
}) {
  const clamp = (m: number) => Math.min(to, Math.max(from, m));
  const point = (r: number, m: number) => {
    const angle =
      ((-150 + ((clamp(m) - from) / (to - from)) * 300 - 90) * Math.PI) / 180;
    return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)].map(
      (v) => v.toFixed(1)
    );
  };
  const arc = (r: number, a: number, b: number) => {
    const large = ((clamp(b) - clamp(a)) / (to - from)) * 300 > 180 ? 1 : 0;
    return `M${point(r, a).join(" ")} A${r} ${r} 0 ${large} 1 ${point(r, b).join(" ")}`;
  };

  const step = Math.min(60, (OUTER - INNER) / Math.max(1, tracks.length));
  const width = step * 0.72;
  const radius = (i: number) => OUTER - width / 2 - i * step;
  const [handX, handY] = point(OUTER + 12, now);
  const [innerX, innerY] = point(OUTER - tracks.length * step, now);

  const hours: number[] = [];
  const everyHours = to - from > 600 ? 120 : 60;
  for (let m = Math.ceil(from / 60) * 60; m <= to; m += everyHours) hours.push(m);

  return (
    <div className="relative w-full aspect-square">
      <svg viewBox="0 0 640 640" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {tracks.map((track, i) => (
          <g key={track.key} fill="none" strokeWidth={width}>
            <path d={arc(radius(i), from, to)} stroke="var(--raised)" />
            {track.lessons.map((lesson) => (
              <path
                key={lesson.id}
                d={arc(radius(i), lesson.start, lesson.end)}
                stroke={
                  now >= lesson.end
                    ? "#3d7683"
                    : now >= lesson.start
                    ? "var(--accent)"
                    : "var(--soft)"
                }
              />
            ))}
          </g>
        ))}
        <path d={`M${innerX} ${innerY} L${handX} ${handY}`} stroke="var(--pick)" strokeWidth="3" />
        <circle cx={handX} cy={handY} r="9" fill="var(--pick)" />
        <g fill="var(--muted)" fontSize="14" textAnchor="middle">
          {hours.map((m) => {
            const [x, y] = point(OUTER + 34, m);
            return (
              <text key={m} x={x} y={y} dominantBaseline="middle">
                {clock(m)}
              </text>
            );
          })}
        </g>
        <g fill="var(--ink)" fontWeight="600" textAnchor="middle" fontSize={Math.min(15, step * 0.75)}>
          {tracks.map((track, i) => (
            <text key={track.key} x={CENTER} y={CENTER + radius(i)} dominantBaseline="middle">
              {track.label}
            </text>
          ))}
        </g>
      </svg>
      <div className="absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2 text-center">
        <div className="font-display text-[clamp(28px,4.6vw,60px)] leading-none tabular-nums">
          {clock(now)}
        </div>
        <div className="mt-2 text-sm text-muted">{caption}</div>
      </div>
    </div>
  );
}

export default OrbitDial;
