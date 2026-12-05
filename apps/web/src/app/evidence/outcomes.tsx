import {
  addressUrl,
  blockUrl,
  short,
  testEth,
  txUrl,
  type ChainEvidence,
} from '../../lib/chain-evidence';
import './outcomes.css';

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children} ↗
    </a>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="kv">
      <span>{k}</span>
      <span>{children}</span>
    </div>
  );
}

/**
 * The two governed-account outcomes side by side: the permitted research receipt and the
 * policy rejection. The rejection shows as not run until a mined rejection is recorded.
 */
export function Outcomes({ evidence }: { evidence: ChainEvidence }) {
  const { allowed, rejected } = evidence;
  return (
    <section className="outcomes" aria-labelledby="outcomes-title">
      <h2 id="outcomes-title">Onchain outcomes</h2>
      <p className="outcomes-lede">
        Both actions use the agent&apos;s restricted authority through its governed account on{' '}
        {evidence.network}. Each one links to the public transaction.
      </p>
      <div className="outcome-pair">
        <article className="outcome allowed">
          <span className="outcome-tag">Allowed · mined</span>
          <h3>Research receipt submitted</h3>
          <p>
            The agent recorded the hash of its verified research in the organizer&apos;s receipt
            contract. The governed account permits exactly this call.
          </p>
          <Row k="Transaction">
            <Ext href={txUrl(allowed.hash)}>{short(allowed.hash)}</Ext>
          </Row>
          <Row k="Block">
            <Ext href={blockUrl(allowed.block)}>{allowed.block}</Ext>
          </Row>
          <Row k="Inner execution">{allowed.innerExecution.toLowerCase()}</Row>
          <Row k="Receipt contract">
            <Ext href={addressUrl(allowed.receipt)}>{short(allowed.receipt)}</Ext>
          </Row>
          <Row k="Result hash">
            <code>{short(allowed.resultHash)}</code>
          </Row>
          <Row k="Fee">{testEth(allowed.feeWei)}</Row>
        </article>
        {rejected ? (
          <article className="outcome rejected">
            <span className="outcome-tag">Rejected · mined</span>
            <h3>Forbidden call stopped by policy</h3>
            <p>
              A scripted negative test used the same restricted authority to call a target the
              policy does not allow. The governed account reverted it on chain. This is a test, not
              a decision made by the agent.
            </p>
            <Row k="Transaction">
              <Ext href={txUrl(rejected.transaction_hash)}>{short(rejected.transaction_hash)}</Ext>
            </Row>
            <Row k="Block">
              <Ext href={blockUrl(rejected.block_number)}>{rejected.block_number}</Ext>
            </Row>
            <Row k="Reverted with">
              <code>{rejected.decoded_error}</code>
            </Row>
            <Row k="Forbidden target">
              <Ext href={addressUrl(rejected.forbidden_target)}>
                {short(rejected.forbidden_target)}
              </Ext>
            </Row>
            <Row k="Fee">{testEth(rejected.fee_paid_wei)}</Row>
          </article>
        ) : (
          <article className="outcome pending">
            <span className="outcome-tag">Rejected · not run yet</span>
            <h3>Forbidden call stopped by policy</h3>
            <p>
              The public negative test has not run yet. When it does, a scripted call to a target
              the policy does not allow will be reverted on chain, and its transaction will appear
              here.
            </p>
            <p className="outcome-note">
              No rejection is shown until a mined transaction exists. A simulation is not evidence.
            </p>
          </article>
        )}
      </div>
    </section>
  );
}
