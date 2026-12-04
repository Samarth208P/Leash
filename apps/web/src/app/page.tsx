import Link from 'next/link';
import Image from 'next/image';
export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="herotxt">
          <span className="chip">● &nbsp; Agent onboarding</span>
          <h1>Give your agent a place to start.</h1>
          <p>Request a research agent, set its permissions, and see exactly what it can do.</p>
          <div className="actions">
            <Link href="/dashboard/new" className="btn black">
              Create a request ↗
            </Link>
            <Link className="btn" href="/setup">
              Set up an agent
            </Link>
          </div>
        </div>
        <div className="artbox">
          <Image
            priority
            className="scout-art"
            src="/scout.webp"
            width={667}
            height={839}
            alt="Scout, a mint balloon dog wearing a blue leash"
          />
        </div>
      </section>
      <section className="sec">
        <div className="secHead">
          <h2>From request to report</h2>
          <Link href="/guide">Read the guide ↗</Link>
        </div>
        <div className="steps">
          {[
            [
              '01',
              'Set the scope',
              'Choose one repository and the checks your agent needs.',
              '/dashboard/new',
            ],
            [
              '02',
              'Review access',
              'Use your private setup link to review and sign the request.',
              '/setup',
            ],
            [
              '03',
              'Inspect the evidence',
              'Open the report to see each observation and its timestamp.',
              '/dashboard',
            ],
          ].map(([n, h, p, url]) => (
            <Link className="tile" key={n} href={url!}>
              <span className="num">{n}</span>
              <h3>{h} ↗</h3>
              <p>{p}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
