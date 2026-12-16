import { Link } from "../router";
import { Arrow, Eyebrow, Plate, SectionHead, StatusChip } from "../components";
import { DISCIPLINES, PROJECTS, TIMELINE } from "../data";
import { PROFILES } from "../../data/contact";

const FEATURED = ["workgraph", "mautkamela", "projskep", "lifeos", "auditorium", "kasareconomy"];

export default function Home() {
  const features = FEATURED.map((id) => PROJECTS.find((p) => p.id === id)!).filter(Boolean);

  return (
    <>
      {/* 00 — opening */}
      <section className="hero wrap">
        <div className="hero__grid">
          <div className="hero__main">
            <Eyebrow>Independent practice · Noida, India · est. 2020</Eyebrow>
            <h1 className="hero__title" data-reveal>
              <span className="hero__line">One person,</span>
              <span className="hero__line hero__line--shift">many <em>practices.</em></span>
            </h1>
            <div className="hero__foot mono">
              <span>Design / Systems / Research / Sound / Words</span>
              <span className="hero__asterisk">✳</span>
              <span>Scroll to read ↓</span>
            </div>
          </div>
          <aside className="hero__aside" data-reveal>
            <div className="hero__aside-rule" />
            <p className="hero__name">Swapnil S. Karki <span className="mono">— “Swappy”</span></p>
            <p>
              AI product designer, UX systems thinker, frontend creative technologist. I work across
              interfaces, local-first software, community infrastructure, music and writing.
            </p>
            <p className="mono hero__location">Noida, Uttar Pradesh, India</p>
            <Link to="/about" className="textlink">
              Read the practice <Arrow />
            </Link>
          </aside>
        </div>
      </section>

      {/* marquee — the practice in one line */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((k) => (
            <span key={k}>
              Design <i>✳</i> <b>Systems</b> <i>✳</i> Research <i>✳</i> <b>Sound</b> <i>✳</i> Words <i>✳</i> Local-first <i>✳</i> <b>Est. 2020</b> <i>✳</i>{" "}
            </span>
          ))}
        </div>
      </div>

      {/* 01 — position */}
      <section className="section section--position">
        <div className="wrap">
          <SectionHead
            no="01"
            label="Position"
            title={<>A practice, <em>not a pitch.</em></>}
            aside={<span className="mono">On building close to the machine, and to people.</span>}
          />
          <div className="position__grid">
            <div className="position__margin mono" data-reveal>
              <span>AI Product Designer</span>
              <span>UX Systems</span>
              <span>Frontend Creative Technologist</span>
              <span>Community Infrastructure</span>
            </div>
            <div className="position__body" data-reveal>
              <p className="lede">
                I build local-first AI systems, hospitality platforms and campus marketplaces —
                Python/FastAPI or React/TypeScript on SQLite, with Ollama where intelligence should
                stay on the machine.
              </p>
              <p>
                The through-line is systems people can actually inhabit: a campus marketplace born
                from a recurring problem, five small apps for a guesthouse with no cloud between
                check-in and bill, a public water atlas for a village corridor, a four-movement
               spoken-word work, and a poetry archive that refuses to be a product funnel.
              </p>
              <Link to="/work" className="textlink">
                All work <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 02 — selected work */}
      <section className="section section--work">
        <div className="wrap">
          <SectionHead
            no="02"
            label="Selected work"
            title={<>Things made <em>and kept.</em></>}
            aside={<span className="mono">Six of {PROJECTS.length} archive entries.</span>}
          />
          <div className="features">
            {features.map((p) => (
              <Link
                key={p.id}
                to={`/work/${p.slug}`}
                className="feature"
                data-reveal
              >
                <div className="feature__top mono">
                  <span>{p.no} / {p.category}</span>
                  <StatusChip text={p.badge} />
                </div>
                <Plate project={p} />
                <div className="feature__body">
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  <span className="feature__more mono">Open case study <Arrow /></span>
                </div>
              </Link>
            ))}
          </div>
          <div className="section__end mono">
            <Link to="/work">Full index — {PROJECTS.length} entries <Arrow /></Link>
          </div>
        </div>
      </section>

      {/* 03 — disciplines */}
      <section className="section section--disciplines">
        <div className="wrap">
          <SectionHead
            no="03"
            label="Disciplines"
            title={<>One practice, <em>several doors.</em></>}
            aside={<span className="mono">Counts from the source archive.</span>}
          />
          <div className="disciplines">
            {DISCIPLINES.map((d) => (
              <Link key={d.no} to="/work" className="discipline" data-reveal>
                <span className="discipline__no mono">{d.no}</span>
                <span className="discipline__title">{d.title}</span>
                <span className="discipline__note mono">{d.note}</span>
                <span className="discipline__count mono">{String(d.count).padStart(2, "0")}</span>
                <Arrow />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 04 — chronology */}
      <section className="section section--chronology">
        <div className="wrap">
          <SectionHead
            no="04"
            label="Chronology"
            title={<>A record, <em>not a résumé.</em></>}
            aside={<Link to="/timeline" className="textlink">Complete timeline <Arrow /></Link>}
          />
          <ol className="chronology">
            {TIMELINE.slice(0, 8).map((t, i) => (
              <li key={i} data-reveal>
                <span className="chronology__year mono">{t.year}</span>
                <span className="chronology__dot" aria-hidden="true" />
                <span className="chronology__title">{t.title}</span>
                <span className="chronology__kind mono">{t.kind}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 05 — contact */}
      <section className="section section--contact">
        <div className="wrap contact-band">
          <Eyebrow no="05">Contact</Eyebrow>
          <h2 data-reveal>Let’s make <em>something.</em></h2>
          <div className="contact-band__grid">
            <p>
              Three lines is enough — what it is, who it’s for, and when you need it. I’ll reply with a
              direction, references and a plan.
            </p>
            <div className="contact-band__links">
              <Link to="/contact" className="biglink">Start a brief <Arrow /></Link>
              <div className="contact-band__profiles mono">
                {PROFILES.map((p, i) => (
                  <a key={i} href={p.url} target="_blank" rel="noreferrer noopener">
                    {p.label} <span>{p.handle}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
