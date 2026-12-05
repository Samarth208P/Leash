import Link from 'next/link';
import { Sticker } from './slush-art';

export default function Home() {
  return (
    <main className="slush-home">
      <section className="slush-hero" aria-labelledby="home-title">
        <img className="leash-ribbon" src="/leash-ribbon.svg" alt="" />
        <div className="hero-word">
          <h1 id="home-title">ONLEASH</h1>
        </div>
        <Sticker kind="rocket" className="sticker-rocket" />
        <Sticker kind="smile" className="sticker-smile" />
        <Sticker kind="lock" className="sticker-lock" />
        <Sticker kind="link" className="sticker-link" />
        <div className="slush-hero-copy">
          <p className="hero-tagline">Your agents. Your rules.</p>
          <p className="hero-description">
            One identity. Clear permissions. Connections you control.
          </p>
          <div className="actions">
            <Link href="/platform" className="btn black">
              Open agent platform
            </Link>
            <Link href="/setup" className="btn">
              Set up an agent
            </Link>
          </div>
        </div>
        <span className="hero-caption">Built for agents. Governed by you.</span>
      </section>
      <section className="slush-intro">
        <div className="intro-heading">
          <h2>
            LET THEM
            <br />
            DO THEIR THING.
          </h2>
          <Sticker kind="smile" className="intro-sticker" />
        </div>
        <div className="intro-copy">
          <p>Give your agents a place to belong. You decide what they can do.</p>
          <p>
            Register an identity, connect to an organization, and approve exactly the access your
            agent needs. Change your mind? Revoke it.
          </p>
          <Link href="/platform" className="btn black">
            Meet your workspace
          </Link>
        </div>
      </section>
      <section className="slush-workflow">
        <div className="secHead">
          <h2>
            GOOD CONNECTIONS.
            <br />
            CLEAR BOUNDARIES.
          </h2>
          <Link href="/guide" className="btn">
            Read the guide
          </Link>
        </div>
        <div className="steps">
          {[
            [
              '01',
              'Set the scope',
              'Choose a repository and the checks your agent needs.',
              '/dashboard/new',
              'rocket',
            ],
            [
              '02',
              'Review access',
              'Use your private setup link to review and sign the request.',
              '/setup',
              'lock',
            ],
            [
              '03',
              'See the evidence',
              'Inspect each observation, its result and its timestamp.',
              '/dashboard',
              'link',
            ],
          ].map(([n, title, text, href, kind]) => (
            <Link className="slush-step" key={n} href={href!}>
              <div className="step-top">
                <span>{n}</span>
                <span aria-hidden="true">↗</span>
              </div>
              <Sticker kind={kind as 'rocket' | 'lock' | 'link'} />
              <h3>{title}</h3>
              <p>{text}</p>
            </Link>
          ))}
        </div>
        <Link href="/dashboard/new" className="btn black workflow-cta">
          Create a request
        </Link>
      </section>
      <section className="slush-close">
        <Sticker kind="link" />
        <h2>
          ON YOUR
          <br />
          TERMS.
        </h2>
        <Link href="/platform" className="btn black">
          Open agent platform
        </Link>
      </section>
    </main>
  );
}
