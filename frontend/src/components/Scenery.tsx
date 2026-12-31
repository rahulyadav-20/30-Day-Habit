const STARS = [[8, 14], [17, 30], [29, 9], [41, 22], [53, 12], [62, 31], [71, 7], [78, 24], [88, 15], [94, 34], [35, 38], [58, 4]];

/** Stars, sun or moon, clouds and hills. The page around them decides the colours. */
export const Scenery = () => (
  <>
    <div className="stars" aria-hidden="true">{STARS.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.37}s` }} />)}</div>
    <div className="orb" aria-hidden="true" />
    <div className="cloud one" aria-hidden="true" /><div className="cloud two" aria-hidden="true" />
    <svg className="hills" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
      <path className="far" d="M0 190C180 90 330 110 520 170S880 250 1060 150s300-70 380-30v200H0z" />
      <path className="mid" d="M0 240c220-90 420-40 600 0s360 20 520-40 250-30 320 10v110H0z" />
      <path className="near" d="M0 285c260-60 500 10 760 5s470-60 680-25v55H0z" />
    </svg>
  </>
);
