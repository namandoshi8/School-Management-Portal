import { hue } from "@/lib/hue";
import type { Bar } from "@/lib/homeData";

/** Horizontal bars for values out of 100, in different colours unless told not to. */
function ScoreBars({ bars, empty, varied = true }: { bars: Bar[]; empty: string; varied?: boolean }) {
  if (bars.length === 0) return <p className="mt-3 text-muted">{empty}</p>;
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {bars.map((bar, i) => (
        <li key={i} className={varied ? hue(i) : "hue-3"}>
          <div className="flex justify-between gap-3">
            <span>{bar.label}</span>
            <span className="font-semibold tabular-nums">{bar.value}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-raised">
            <div
              className="grow-x h-full rounded-full bg-hue"
              style={{ width: `${Math.min(100, Math.max(0, bar.value))}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default ScoreBars;
