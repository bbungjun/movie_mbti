interface TasteHomePosterProps {
  posterUrl: string;
  onStart: () => void;
}

export function TasteHomePoster({
  posterUrl,
  onStart,
}: TasteHomePosterProps) {
  return (
    <section className="mm-screen mm-home-screen">
      <div
        className="home-poster"
        style={{ backgroundImage: `url(${posterUrl})` }}
        aria-hidden
      />
      <div className="home-side" aria-hidden />
      <div className="home-fade" aria-hidden />

      <header className="home-top">
        <div className="home-logo">
          Movie<i>MBTI</i>
        </div>
        <div className="home-menu" aria-hidden>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth={2}
          >
            <circle cx="12" cy="6" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="18" r="1.5" />
          </svg>
        </div>
      </header>

      <main className="home-content">
        <div className="mm-eyebrow">
          <span className="mm-eyebrow-dot">
            <span />
            <span />
          </span>
          Personal taste analysis
        </div>

        <div className="home-tags">
          <span className="home-tag home-tag--red">Pick watched titles</span>
          <span className="home-tag">Rate them</span>
          <span className="home-tag">Get your taste map</span>
        </div>

        <h1 className="home-title">
          Map your
          <em>content taste</em>
        </h1>

        <p className="home-lede">
          Choose shows and movies you have actually watched, rate them, and get
          a deeper analysis of what your viewing taste is built from.
        </p>

        <div className="home-stats" aria-label="Test summary">
          <span>
            <b>1</b> choose
          </span>
          <span className="home-stats-dot" />
          <span>
            <b>2</b> rate
          </span>
          <span className="home-stats-dot" />
          <span>taste map</span>
        </div>

        <button
          onClick={onStart}
          className="mm-cta mm-cta--glow w-full sm:w-auto"
        >
          Start with watched titles <span className="mm-cta-arrow">-&gt;</span>
        </button>
        <div className="mm-note">Free / no login / based on your ratings</div>
      </main>
    </section>
  );
}
