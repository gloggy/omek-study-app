import { FIGS } from "../figs";

/** Unlinked QA page: every illustration on one screen. */
export function FigGallery() {
  return (
    <div className="fig-gallery">
      {Object.entries(FIGS).map(([id, Fig]) => (
        <figure key={id} className="fig">
          <Fig />
          <figcaption>{id}</figcaption>
        </figure>
      ))}
    </div>
  );
}
