import { createFileRoute } from '@tanstack/react-router';

function HomePage() {
  return (
    <main className="landing">
      <section aria-labelledby="home-title" className="intro">
        <p className="eyebrow">A place for what teams learn</p>
        <h1 className="hero-title" id="home-title">
          Make what you know easier to find.
        </h1>
        <p className="hero-copy">
          A clear foundation for the documents, decisions, and expertise people
          build together every day.
        </p>
      </section>

      <div aria-hidden="true" className="knowledge-stage">
        <svg
          className="knowledge-lines"
          preserveAspectRatio="none"
          viewBox="0 0 520 440"
        >
          <path d="M260 220 110 92" />
          <path d="M260 220 411 105" />
          <path d="M260 220 104 343" />
          <path d="M260 220 420 337" />
        </svg>
        <div className="knowledge-hub">Shared knowledge</div>
        <span className="knowledge-node node-documents">Documents</span>
        <span className="knowledge-node node-decisions">Decisions</span>
        <span className="knowledge-node node-practice">Practice</span>
        <span className="knowledge-node node-expertise">Expertise</span>
      </div>
    </main>
  );
}

export const Route = createFileRoute('/')({
  component: HomePage,
});
