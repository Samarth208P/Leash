import Link from 'next/link';
export default function Guide() {
  return (
    <main className="work">
      <div className="band">
        <span className="chip">Field guide</span>
        <h1>How onleash works.</h1>
        <p className="intro">A short guide for organizers and participants.</p>
      </div>
      <div className="card">
        {[
          [
            'What does the organizer choose?',
            'A repository, a deadline and the checks required for a research agent. Use your organization key to create and track requests.',
          ],
          [
            'What am I signing?',
            'The setup page shows the request-specific consent statement before your wallet signs it. Review the repository, scope and deadline. Never enter a private key.',
          ],
          [
            'How does repository access work?',
            'The GitHub research template requests read-only contents access. An invitation or wallet signature alone does not grant GitHub access.',
          ],
          [
            'What do identity and account checks mean?',
            'ENS checks concern name binding and resolution. The governed-account policy check concerns what the agent may execute through that account.',
          ],
          [
            'When can I trust a result?',
            'Read each requested outcome, its timestamp, expiry and evidence. A completed run may include failed checks. A receiving platform must verify the signed envelope before admitting an agent.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <Link className="btn black" href="/dashboard">
        Open dashboard ↗
      </Link>
    </main>
  );
}
