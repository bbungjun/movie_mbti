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
          개인 취향 분석
        </div>

        <div className="home-tags">
          <span className="home-tag home-tag--red">본 작품 고르기</span>
          <span className="home-tag">별점 매기기</span>
          <span className="home-tag">취향 지도 받기</span>
        </div>

        <h1 className="home-title">
          나의
          <em>콘텐츠 취향 지도</em>
        </h1>

        <p className="home-lede">
          실제로 본 영화와 시리즈를 고르고 별점을 남기면, 내 감상 취향이
          어떤 요소로 이루어져 있는지 깊게 분석해드려요.
        </p>

        <div className="home-stats" aria-label="Test summary">
          <span>
            <b>1</b> 고르기
          </span>
          <span className="home-stats-dot" />
          <span>
            <b>2</b> 평가
          </span>
          <span className="home-stats-dot" />
          <span>취향 분석</span>
        </div>

        <button
          onClick={onStart}
          className="mm-cta mm-cta--glow w-full sm:w-auto"
        >
          본 작품 고르기 시작 <span className="mm-cta-arrow">-&gt;</span>
        </button>
        <div className="mm-note">무료 / 로그인 없이 / 내 평점 기반</div>
      </main>
    </section>
  );
}
