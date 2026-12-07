import { ArrowUpRight } from "lucide-react";
import { DESIGN_URL } from "../../../constants";
import { getImagePath } from "../../../common/utils/image-path";

const PREVIEWS = [
  { id: "design-sticker-pile", path: "/interactions/sticker-pile/", title: "Sticker pile", line: "Peel one up, carry it, slap it down." },
  { id: "design-holo-ticket", path: "/ui/holo-ticket/", title: "Holo ticket", line: "Foil that catches the light as you tilt it." },
  { id: "design-lanyard", path: "/interactions/lanyard/", title: "Lanyard", line: "A pass on a rope you can swing, stretch and flip." },
  { id: "design-sunflower", path: "/art/sunflower/", title: "Sunflower", line: "A seed head drawn by turning one angle again and again." },
] as const;

/** The design site, previewed in the same grid as Labs below it. */
export const DesignPortal = () => (
  <section id="design" aria-labelledby="design-heading" className="labs">
    <h2 id="design-heading" className="labs-heading">
      Design
    </h2>
    <p className="labs-line">Coded art, components and interactions. Play with them, then take the code.</p>
    <ul className="labs-previews" aria-label="From the design site">
      {PREVIEWS.map((p) => (
        <li key={p.id}>
          <a className="labs-preview" href={`${DESIGN_URL}${p.path}`}>
            <span className="labs-preview-frame">
              <img src={getImagePath(p.id)} alt="" width={1200} height={600} loading="lazy" decoding="async" />
            </span>
            <span className="labs-preview-title">{p.title}</span>
            <span className="labs-preview-line">{p.line}</span>
          </a>
        </li>
      ))}
    </ul>
    <p className="labs-route design-route">
      <a className="labs-link" href={DESIGN_URL}>
        design.sammii.dev <ArrowUpRight size={14} className="icon-inline" aria-hidden="true" />
      </a>
    </p>
  </section>
);
