'use client';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main className="wrap page"><div className="stack"><h1>That didn&rsquo;t load</h1><p className="soft">Something went wrong on our side.</p><p><button className="btn" onClick={reset}>Try again</button></p></div></main>;
}
