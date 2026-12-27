import { lessonAt, type ClassBlock } from "@/lib/day";

type Point = [number, number, number?];

const FOOT = 3.4;
const PITCH = 5.2;
// In the same order as the hue classes, so a class keeps its colour everywhere.
const PAINTS = [
  { left: "#7db4ff", right: "#4f8df0", roof: "#d9e9ff", deck: "#a9cdff" },
  { left: "#ff9f8f", right: "#ec7564", roof: "#ffe0da", deck: "#ffc3b8" },
  { left: "#5fd0c0", right: "#34ad9d", roof: "#d3f6f0", deck: "#9be5d9" },
  { left: "#ab9cff", right: "#8371ec", roof: "#e6e1ff", deck: "#cac0ff" },
  { left: "#ffcd6b", right: "#eda93a", roof: "#fff0cf", deck: "#ffdf9f" },
  { left: "#ff9ecb", right: "#ea74ab", roof: "#ffe0ee", deck: "#ffc1df" },
];
// Classes the viewer has nothing to do with.
const PLAIN = { left: "#eef2f8", right: "#d3dcea", roof: "#ffffff", deck: "#e3eaf4" };
const OUTLINE = "#1b255333";
const LIT = "#fff3b0";
const UNLIT = "#3b4a80";
const BUS = 2.2;

const iso = ([x, y, z = 0]: Point) => [(x - y) * 34.6, (x + y) * 20 - z * 40];
const poly = (...points: Point[]) =>
  `M${points.map((p) => iso(p).map((v) => v.toFixed(1)).join(" ")).join(" L")} Z`;

/** The school as a small isometric campus, one building per class. */
function CampusScene({
  classes,
  now,
  selected,
  onSelect,
}: {
  classes: ClassBlock[];
  now: number;
  selected?: number;
  onSelect?: (id: number) => void;
}) {
  const columns = Math.max(1, Math.ceil(Math.sqrt(classes.length * 1.4)));
  const rows = Math.max(1, Math.ceil(classes.length / columns));
  const right = columns * PITCH - 0.2;
  const lawn = rows * PITCH;
  const front = lawn + 2;

  // Fit the frame to the ground plate, plus room for the tallest building.
  const minX = iso([-1, front])[0] - 6;
  const maxX = iso([right, -1])[0] + 6;
  const minY = Math.min(iso([-1, -1])[1], iso([0, 0, 3.4])[1]) - 34;
  const maxY = iso([right, front])[1] + 26;
  const w = maxX - minX;
  const h = maxY - minY;

  const trees: Point[] = [];
  for (let c = 0; c < columns; c++) trees.push([c * PITCH + 4.3, lawn - 0.75]);
  for (let r = 0; r < rows; r++) trees.push([right - 0.75, r * PITCH + 1]);

  const buildings = classes.map((block, i) => {
    const x = (i % columns) * PITCH;
    const y = Math.floor(i / columns) * PITCH;
    const windowRows = Math.max(3, Math.ceil(block.students / 4));
    const height = 2.6 + (i % 3) * 0.25;
    return { block, x, y, height, windowRows, paint: block.mine ? PAINTS[i % PAINTS.length] : PLAIN };
  });

  // The sun crosses the sky between 07:00 and 17:00.
  const day = Math.min(1, Math.max(0, (now - 420) / 600));
  const sunX = minX + w * (0.08 + 0.84 * day);
  const sunY = minY + h * (0.3 - 0.26 * Math.sin(day * Math.PI));

  const box = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => ({
    left: poly([x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]),
    right: poly([x + dx, y + dy, z], [x + dx, y, z], [x + dx, y, z + dz], [x + dx, y + dy, z + dz]),
    top: poly([x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]),
  });
  const bus = box(-0.9, front - 1.35, 0.2, BUS, 0.8, 0.95);
  const [driveX, driveY] = iso([right + 0.8 - BUS, 0]);

  return (
    <div className="relative w-full" style={{ aspectRatio: `${w} / ${h}` }}>
      <svg
        viewBox={`${minX} ${minY} ${w} ${h}`}
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <g className="sun" style={{ transform: `translate(${sunX}px, ${sunY}px)` }}>
          <circle r="46" fill="#ffd25f" opacity="0.3" />
          <circle r="30" fill="#ffc93c" />
        </g>
        {[
          [0.02, 0.1, 1],
          [0.74, 0.04, 1.25],
          [0.9, 0.3, 0.8],
        ].map(([cx, cy, scale], i) => (
          <g key={i} transform={`translate(${minX + w * cx} ${minY + h * cy}) scale(${scale})`}>
            <path
              className="cloud"
              style={{ animationDelay: `${i * -4}s` }}
              fill="#ffffff"
              d="M0 30a16 16 0 0 1 4-31a24 24 0 0 1 45-4a19 19 0 0 1 25 35z"
            />
          </g>
        ))}
        <path
          fill="#6fb884"
          d={poly([-1, front], [right, front], [right, -1], [right, -1, -0.5], [right, front, -0.5], [-1, front, -0.5])}
        />
        <path fill="#bfe8c1" d={poly([-1, -1], [right, -1], [right, front], [-1, front])} />
        <path fill="#7f8bab" d={poly([-1, lawn + 0.25], [right, lawn + 0.25], [right, front], [-1, front])} />
        <path
          d={`M${iso([-1, lawn + 1.1]).join(" ")} L${iso([right, lawn + 1.1]).join(" ")}`}
          stroke="#ffffff"
          strokeWidth="3"
          strokeDasharray="16 14"
        />
        {buildings.map(({ block, x, y, height, windowRows, paint }, i) => {
          const inLesson = Boolean(lessonAt(block.lessons, now));
          const rowHeight = (height - 0.6) / windowRows;
          const present = block.students - block.absent;
          return (
            <g
              key={block.id}
              className="building"
              style={{ animationDelay: `${i * 90}ms` }}
              stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round">
              <path
                fill="#94cf9c" stroke="none"
                d={poly([x + FOOT, y + 0.5], [x + FOOT + 1.1, y + 1], [x + FOOT + 1.1, y + FOOT + 0.5], [x + FOOT, y + FOOT])}
              />
              <path
                fill={paint.left}
                d={poly([x, y + FOOT], [x + FOOT, y + FOOT], [x + FOOT, y + FOOT, height], [x, y + FOOT, height])}
              />
              <path
                fill={paint.right}
                d={poly([x + FOOT, y + FOOT], [x + FOOT, y], [x + FOOT, y, height], [x + FOOT, y + FOOT, height])}
              />
              <path
                fill={paint.roof}
                d={poly([x, y, height], [x + FOOT, y, height], [x + FOOT, y + FOOT, height], [x, y + FOOT, height])}
              />
              <path
                fill={paint.deck}
                d={poly(
                  [x + 0.3, y + 0.3, height],
                  [x + FOOT - 0.3, y + 0.3, height],
                  [x + FOOT - 0.3, y + FOOT - 0.3, height],
                  [x + 0.3, y + FOOT - 0.3, height]
                )}
              />
              <path
                fill="#1b2553" stroke="none"
                d={poly([x + FOOT, y + 2.1], [x + FOOT, y + 1.3], [x + FOOT, y + 1.3, 1.1], [x + FOOT, y + 2.1, 1.1])}
              />
              {Array.from({ length: block.students }, (_, n) => {
                const a = x + 0.3 + (n % 4) * 0.74;
                const top = height - 0.35 - Math.floor(n / 4) * rowHeight;
                const bottom = top - rowHeight * 0.65;
                return (
                  <path
                    key={n}
                    className="window"
                    stroke="none"
                    fill={block.mine && inLesson && n < present ? LIT : UNLIT}
                    d={poly(
                      [a, y + FOOT, top],
                      [a + 0.54, y + FOOT, top],
                      [a + 0.54, y + FOOT, bottom],
                      [a, y + FOOT, bottom]
                    )}
                  />
                );
              })}
            </g>
          );
        })}
        {trees.map((tree, i) => {
          const [x, y] = iso(tree);
          return (
            <g key={i} className="tree" style={{ animationDelay: `${i * -0.7}s` }}>
              <path d={`M${x} ${y} v-24`} stroke="#8a5a3c" strokeWidth="5" />
              <circle cx={x} cy={y - 36} r="18" fill="#2fa866" />
              <circle cx={x - 5} cy={y - 42} r="9" fill="#66cf8f" />
            </g>
          );
        })}
        <g className="bus" style={{ "--dx": `${driveX}px`, "--dy": `${driveY}px` } as React.CSSProperties}>
          <path fill="#ffc21f" d={bus.left} />
          <path fill="#e39f00" d={bus.right} />
          <path fill="#ffe08a" d={bus.top} />
          {[0, 1, 2].map((n) => (
            <path key={n} fill="#dff1ff" d={box(-0.75 + n * 0.68, front - 0.55, 0.65, 0.5, 0, 0.32).left} />
          ))}
          {[0.35, 1.7].map((dx) => {
            const [cx, cy] = iso([-0.9 + dx, front - 0.55, 0.15]);
            return <circle key={dx} cx={cx} cy={cy} r="8" fill="#1b2553" />;
          })}
        </g>
      </svg>
      {buildings.map(({ block, x, y, height }) => {
        const [px, py] = iso([x + FOOT / 2, y + FOOT / 2, height]);
        const style = {
          left: `${(((px - minX) / w) * 100).toFixed(2)}%`,
          top: `${(((py - minY) / h) * 100).toFixed(2)}%`,
        };
        const base =
          "absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-md border-2 px-2.5 text-sm font-semibold transition whitespace-nowrap";
        return block.mine && onSelect ? (
          <button
            key={block.id}
            type="button"
            onClick={() => onSelect(block.id)}
            aria-pressed={selected === block.id}
            style={style}
            className={`${base} min-w-11 min-h-11 ${
              selected === block.id ? "scale-110 border-ink bg-ink text-white"
                : "border-white bg-white text-ink hover:scale-110"
            }`}
          >
            {block.name}
          </button>
        ) : (
          <span key={block.id} style={style} className={`${base} min-h-8 border-white bg-white text-ink`}>
            {block.name}
          </span>
        );
      })}
    </div>
  );
}

export default CampusScene;
