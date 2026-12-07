import { ArrowUpRight } from "lucide-react";
import { DESIGN_URL } from "../../../constants";

/** The route to the design site, in the same type and link style as the Labs boundary above it. */
export const DesignPortal = () => (
  <section id="design" aria-labelledby="design-heading" className="labs">
    <h2 id="design-heading" className="labs-heading">
      Design
    </h2>
    <p className="labs-line">Coded art, components and interactions. Play with them, then take the code.</p>
    <p className="labs-route design-route">
      <a className="labs-link" href={DESIGN_URL}>
        design.sammii.dev <ArrowUpRight size={14} className="icon-inline" aria-hidden="true" />
      </a>
    </p>
  </section>
);
