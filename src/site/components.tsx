import type { ReactNode } from "react";
import { Link, useRoute } from "./router";
import type { Project } from "./data";

/* ── chrome ────────────────────────────────────────────────────────────── */

const NAV = [
  { to: "/work", label: "Work" },
  { to: "/about", label: "About" },
  { to: "/timeline", label: "Timeline" },
  { to: "/writing", label: "Writing" },
  { to: "/contact", label: "Contact" },
];

export function Masthead() {
  const path = useRoute();
  return (
    <header className="masthead">
      <div className="masthead__inner wrap">
        <Link to="/" className="brand" aria-label="Swapnil S. Karki — home">
          <span className="brand__name">Swapnil S. Karki</span>
          <span className="brand__slash">/</span>
          <span className="brand__role">Independent practice</span>
        </Link>
        <nav className="nav" aria-label="Primary">
          {NAV.map((item) => {
            const current = path === item.to || (item.to === "/work" && path.startsWith("/work/"));
            return (
              <Link key={item.to} to={item.to} className="nav__link" aria-current={current ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link to="/contact" className="masthead__chip">
          <span className="pulse" aria-hidden="true" />
          Briefs welcome
        </Link>
        <div className="masthead__meta" aria-hidden="true">
          NOIDA, IN <span className="dot" /> 2026
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          <div>
            <div className="eyebrow">Index / end of the archive</div>
            <p className="footer__wordmark">
              Swapnil <i>S.</i> Karki
            </p>
            <p className="footer__line">Design <i>/</i> systems <i>/</i> sound <i>/</i> words</p>
          </div>
          <div className="footer__links">
            <Link to="/board" className="footer__board">Enter the board <Arrow /></Link>
            <Link to="/work" className="footer__board">Read the work <Arrow /></Link>
            <Link to="/work/kasareconomy" className="footer__board">Kasar work <Arrow /></Link>
          </div>
        </div>
        <div className="footer__bottom mono">
          <span>Swapnil S. Karki — independent practice</span>
          <span>Noida, Uttar Pradesh, India</span>
          <span>Source archive, 2026. Nothing invented.</span>
          <Link to="/" className="footer__top-link">Back to top ↑</Link>
        </div>
      </div>
    </footer>
  );
}

export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/* ── editorial primitives ─────────────────────────────────────────────── */

export function Eyebrow({ children, no }: { children: ReactNode; no?: string }) {
  return (
    <div className="eyebrow">
      {no && <span className="eyebrow__no">{no}</span>}
      <span>{children}</span>
    </div>
  );
}

export function SectionHead({
  no,
  label,
  title,
  aside,
}: {
  no: string;
  label: string;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div className="section-head__meta">
        <Eyebrow no={no}>{label}</Eyebrow>
      </div>
      <h2 className="section-head__title">{title}</h2>
      {aside && <div className="section-head__aside">{aside}</div>}
    </div>
  );
}

export function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="meta-item">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function StatusChip({ text }: { text?: string }) {
  if (!text) return null;
  return <span className="status-chip mono" data-badge={text}>{text}</span>;
}

/* ── figure: art built from real project metadata, never a fake screenshot ── */

function Art({ project }: { project: Project }) {
  const { art, no, title } = project;
  const frame = "plate-svg";
  if (art === "graph") {
    const nodes = [
      { x: 28, y: 40, w: 150, h: 54, t: "INTERNSHIPS" },
      { x: 28, y: 286, w: 150, h: 54, t: "FREELANCE" },
      { x: 462, y: 40, w: 150, h: 54, t: "PART-TIME" },
      { x: 462, y: 286, w: 150, h: 54, t: "RESEARCH" },
    ];
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        {nodes.map((n) => (
          <g key={n.t}>
            <path d={`M ${n.x + n.w / 2} ${n.y + (n.y < 200 ? n.h : 0)} L 320 200`} />
            <rect x={n.x} y={n.y} width={n.w} height={n.h} />
            <text x={n.x + 12} y={n.y + 32}>{n.t}</text>
          </g>
        ))}
        <rect className="solid" x="240" y="158" width="160" height="84" />
        <text className="solid-text" x="320" y="206" textAnchor="middle">{shortTitle(title)}</text>
      </svg>
    );
  }
  if (art === "telemetry") {
    const labels = ["SLEEP", "WORKOUTS", "FOOD", "SPENDING", "STUDY", "TASKS"];
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        {labels.map((l, i) => (
          <g key={l}>
            <text x="34" y={62 + i * 55}>{l}</text>
            <path d={`M 190 ${54 + i * 55} H 606`} />
            <rect className="solid" x="190" y={49 + i * 55} width="10" height="10" />
          </g>
        ))}
      </svg>
    );
  }
  if (art === "spectrum") {
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        <path className="wave" d="M24 200 C60 200 68 92 104 200 S148 308 184 200 S228 130 264 200 S308 270 344 200 S388 78 424 200 S468 322 504 200 S548 142 616 200" />
        <text x="24" y="62">2048-POINT FFT</text>
        <text x="616" y="62" textAnchor="end">100K+ ASSETS</text>
        <text x="320" y="352" textAnchor="middle">HNSW INDEX</text>
        <path d="M24 330 H616 M320 330 V370" />
      </svg>
    );
  }
  if (art === "movements") {
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        {["I", "II", "III", "IV"].map((m, i) => (
          <g key={m}>
            <rect x={30 + i * 150} y="90" width="130" height="220" />
            <text className="big" x={95 + i * 150} y="180" textAnchor="middle">{m}</text>
            <text x={95 + i * 150} y="216" textAnchor="middle">{i === 0 ? "OBSERVER" : i === 1 ? "AUDITORIUM" : i === 2 ? "GAMBLER" : "LOVER / THINKER"}</text>
          </g>
        ))}
        <text x="320" y="362" textAnchor="middle">EN / HI — UR</text>
      </svg>
    );
  }
  if (art === "fair") {
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path d={`M ${50 + i * 112} 320 V 190 A 46 46 0 0 1 ${142 + i * 112} 190 V 320`} />
            <circle cx={96 + i * 112} cy="250" r="9" />
          </g>
        ))}
        <text className="big" x="320" y="110" textAnchor="middle">maut ka mela</text>
        <text x="320" y="372" textAnchor="middle">JASHN-E-MRITYU · NO HERO, NO CTA</text>
      </svg>
    );
  }
  if (art === "atlas") {
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M 320 ${110 + i * 34} C ${170 - i * 20} ${110 + i * 34}, ${170 - i * 20} ${330 - i * 26}, 320 ${330 - i * 26} C ${470 + i * 20} ${330 - i * 26}, ${470 + i * 20} ${110 + i * 34}, 320 ${110 + i * 34}`} />
        ))}
        {[
          { x: 170, y: 120, t: "GADHOLI" },
          { x: 470, y: 160, t: "MAT" },
          { x: 300, y: 360, t: "MATERNA" },
          { x: 520, y: 320, t: "CRANK'S RIDGE" },
        ].map((n) => (
          <g key={n.t}>
            <rect className="solid" x={n.x - 4} y={n.y - 4} width="8" height="8" />
            <text x={n.x + 12} y={n.y + 4}>{n.t}</text>
          </g>
        ))}
      </svg>
    );
  }
  if (art === "flow") {
    const steps =
      project.id === "supriyo"
        ? ["PHOTO", "ORDER", "WHATSAPP", "CHECKOUT", "SHIP", "DELIVER"]
        : project.id === "stars-pines"
          ? ["GUEST", "CAFE", "FAMILY", "STAFF", "DASHBOARD"]
          : ["PHOTO", "WHATSAPP", "ORDER"];
    const w = 560 / steps.length;
    return (
      <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
        {steps.map((s, i) => (
          <g key={s}>
            <rect x={40 + i * w} y="160" width={w - 14} height="80" />
            <text x={40 + i * w + 10} y="206">{s}</text>
            {i < steps.length - 1 && <path d={`M ${40 + i * w + w - 14} 200 h 14`} />}
          </g>
        ))}
        <text x="320" y="330" textAnchor="middle">{project.id === "supriyo" ? "EXPRESS + SQLITE · CASHFREE" : "LOCAL-FIRST · NO CLOUD"}</text>
      </svg>
    );
  }
  return (
    <svg className={frame} viewBox="0 0 640 400" aria-hidden="true">
      <path d="M30 30 H610 M30 370 H610 M30 30 V370" />
      <text className="huge" x="52" y="300">{no}</text>
      <text x="52" y="340">{shortTitle(title)}</text>
      <path d="M470 40 L610 180 M610 40 L470 180" />
    </svg>
  );
}

function shortTitle(title: string) {
  return title.length > 13 ? `${title.slice(0, 12)}…` : title;
}

export function Plate({ project, className = "" }: { project: Project; className?: string }) {
  return (
    <figure className={`plate plate--${project.art} ${className}`} data-reveal>
      <div className="plate__canvas">
        <Art project={project} />
      </div>
      <figcaption className="plate__caption mono">
        <span>Fig. {project.no}</span>
        <span>{project.category}</span>
        <span>{project.year}</span>
      </figcaption>
    </figure>
  );
}

export function Paragraphs({ items }: { items: string[] }) {
  return (
    <div className="prose">
      {items.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/* ── process board — the thinking, not just the outcome ──────────────────
   Every case study shows how the work was approached: the problem, the
   recorded decisions, the built artefacts, the current state. Each frame
   is tagged RECORDED when the archive holds it and NOT IN THE ARCHIVE
   when it doesn't — gaps are shown honestly, never filled with
   invention. */

const PROBLEM_RE =
  /problem|recurring|needed|no central|fragmented|scattered|manual|hard to|difficult|repeated|issue|because|so that|in order to/i;

export function ProcessBoard({ project }: { project: Project }) {
  const problem = project.paragraphs.find((t) => PROBLEM_RE.test(t));
  const decisions = project.facts;
  const builds = project.links;
  const anyRecorded = Boolean(problem || decisions.length || builds.length);

  const frames: { label: string; ok: boolean; node: ReactNode }[] = [
    {
      label: "Problem",
      ok: Boolean(problem),
      node: <p className="proc__text">{problem}</p>,
    },
    {
      label: "Decisions",
      ok: decisions.length > 0,
      node: (
        <dl className="facts">
          {decisions.map((f) => (
            <div className="fact" key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      label: "Built",
      ok: builds.length > 0,
      node: (
        <div className="linklist">
          {builds.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noreferrer noopener">
              <span>{l.label}</span>
              <span className="mono" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      ),
    },
    {
      label: "State",
      ok: Boolean(project.badge || project.status),
      node: (
        <p className="proc__text">
          <StatusChip text={project.badge} /> <span className="mono proc__state">{project.year}</span>
        </p>
      ),
    },
  ];

  return (
    <div className="proc" data-reveal>
      <div className="proc__head mono">
        <span>Process — how the thinking ran</span>
        <span className="proc__headnote">recorded, or honestly empty</span>
      </div>
      <div className="proc__grid">
        {frames.map((f, i) => (
          <div key={f.label} className={`proc__frame${f.ok ? "" : " proc__frame--empty"}`}>
            <div className="proc__framehead mono">
              <b>
                {String(i + 1).padStart(2, "0")} / {f.label}
              </b>
              <span className={`proc__tag${f.ok ? "" : " proc__tag--missing"}`}>
                {f.ok ? "RECORDED" : "NOT IN THE ARCHIVE"}
              </span>
            </div>
            {f.ok ? (
              f.node
            ) : (
              <p className="proc__empty">Not documented in the source archive — nothing invented to fill the gap.</p>
            )}
          </div>
        ))}
      </div>
      <div className="proc__missing">
        <span className="mono">EVIDENCE WANTED</span>
        <p>
          Research notes, sketches, user flows, interface comparisons and iteration records from
          this period are {anyRecorded ? "mostly " : ""}not part of the archive yet. Adding them
          would show the process itself — this page only shows what was recorded.
        </p>
      </div>
    </div>
  );
}
