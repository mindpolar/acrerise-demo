import { balconyFor, HOMES, type HomeId } from "@/shared/building";
import { FURNITURE } from "../_scene/furniture";
import { outline, planParts } from "../_scene/plan";

const n = (v: number) => Number(v.toFixed(3));

/**
 * The flat plan of a home, in metres. Drawn from the same data as the model, so
 * the two lie exactly on top of each other. `data-plan-anchor` marks the 12 x 9
 * rectangle the camera lines up with.
 */
export function PlanDrawing({ home, selected, onSelect }: { home: HomeId; selected: string | null; onSelect: (id: string) => void }) {
  const { solids, glazing, doors } = planParts(home);
  const walls = outline(solids);
  const b = balconyFor(15);
  return (
    <svg className="d1-plan" viewBox="-1.6 -1.6 15.2 14.2" role="group" aria-label={`Floor plan of ${HOMES[home].name}`}>
      <rect data-plan-anchor x={0} y={0} width={12} height={9} fill="none" />
      <g>
        {HOMES[home].rooms.map((r) => (
          <path
            key={r.id}
            className="d1-room"
            data-on={selected === r.id}
            onClick={() => onSelect(r.id)}
            d={r.rects.map((q) => `M${q.u0} ${q.v0}H${q.u1}V${q.v1}H${q.u0}Z`).join("")}
          />
        ))}
      </g>
      <g className="d1-ink d1-ink-late" pointerEvents="none">
        {FURNITURE[home]
          .filter((p) => !p.hidden)
          .map((p, i) =>
            p.round ? (
              <circle key={i} cx={n(p.u)} cy={n(p.v)} r={n(p.w / 2)} pathLength={1} />
            ) : (
              <rect key={i} x={n(p.u - p.w / 2)} y={n(p.v - p.d / 2)} width={n(p.w)} height={n(p.d)} rx={p.r ?? 0} pathLength={1} />
            ),
          )}
      </g>
      <g className="d1-ink" pointerEvents="none">
        <rect x={b.u0} y={b.v0 + 0.12} width={b.u1 - b.u0} height={b.v1 - b.v0 - 0.12} rx={0.6} pathLength={1} />
        {glazing.map(({ box: g, along }, i) => (
          <g key={i}>
            <rect x={n(g.x0)} y={n(g.y0)} width={n(g.x1 - g.x0)} height={n(g.y1 - g.y0)} pathLength={1} />
            {along === "u" ? (
              <path d={`M${n(g.x0)} ${n((g.y0 + g.y1) / 2)}H${n(g.x1)}`} pathLength={1} />
            ) : (
              <path d={`M${n((g.x0 + g.x1) / 2)} ${n(g.y0)}V${n(g.y1)}`} pathLength={1} />
            )}
          </g>
        ))}
        {doors.map((d, i) => (
          <path key={i} pathLength={1} d={`M${n(d.hinge[0])} ${n(d.hinge[1])}L${n(d.open[0])} ${n(d.open[1])}A${n(d.r)} ${n(d.r)} 0 0 ${d.sweep} ${n(d.end[0])} ${n(d.end[1])}`} />
        ))}
      </g>
      <g className="d1-poche" pointerEvents="none">
        {solids.map((s, i) => (
          <rect key={i} x={n(s.x0)} y={n(s.y0)} width={n(s.x1 - s.x0)} height={n(s.y1 - s.y0)} />
        ))}
      </g>
      <path className="d1-ink" pointerEvents="none" d={walls.segs.map((s) => `M${s[0]} ${s[1]}L${s[2]} ${s[3]}`).join("")} />
      <g className="d1-dims" aria-hidden="true">
        <path d="M0 -.95H12M0 -1.2V-.45M12 -1.2V-.45M6 -1.1V-.8M12.95 0V9M12.45 0H13.2M12.45 9H13.2" />
        <path className="d1-tick" d="M-.13 -.82L.13 -1.08M5.87 -.82L6.13 -1.08M11.87 -.82L12.13 -1.08M12.82 .13L13.08 -.13M12.82 9.13L13.08 8.87" />
        <text x={3} y={-1.1}>6.0 m</text>
        <text x={9} y={-1.1}>6.0 m</text>
        <text x={0} y={0} transform="translate(13.38 4.5) rotate(-90)">9.0 m</text>
      </g>
    </svg>
  );
}
