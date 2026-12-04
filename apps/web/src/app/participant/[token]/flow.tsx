'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAccount, useConnect, useDisconnect, useSignMessage } from 'wagmi';
import type { CheckName, CheckOutcome } from '@leash/shared';
import {
  participantSteps,
  type ApiResult,
  type ParticipantStep,
  type ParticipantView,
} from '@/lib/participant/schema';
import { closedMessage, outcomeMessage } from '@/lib/participant/messages';
import {
  requestWalletChallenge,
  submitConsent,
  startGithubInstall,
  submitWalletSignature,
} from './actions';
import { ErrorBubble, notify as bubble } from '../../chrome';
import { getAgentChallenge, verifyAgent } from './actions';
import { withdrawConsent } from './chain-actions';
import { ChainApproval } from './chain-approval';
import { WalletProviders } from './wallet';

const checkLabels: Record<CheckName, string> = {
  operator_consent: 'Agree to the request',
  team_membership: 'Team membership',
  proof_of_personhood: 'Proof of personhood',
  github_access: 'Read access to the repository',
  agent_control: 'Control of your existing agent',
  agent_wallet_control: "Control of the agent's wallet",
  ens_binding: 'ENS name',
  ens_resolution: 'ENS resolution',
  account_policy: 'Governed account policy',
  runtime: 'Agent is reachable',
  sample_task: 'Sample task',
};

type Notice = { tone: 'error' | 'info'; text: string };

function explain(result: Extract<ApiResult<unknown>, { ok: false }>): string {
  switch (result.code) {
    case 'adapter_unavailable':
      return "Leash can't verify this step yet: the server isn't set up for it. Nothing was recorded.";
    case 'consent_mismatch':
      return 'The request changed since this page loaded. Reload the page and sign again.';
    case 'challenge_used_or_expired':
    case 'challenge_replaced':
      return 'That signing request expired or was replaced. Try again.';
    case 'request_locked':
      return 'This request no longer accepts changes.';
    case 'not_found':
      return "This setup link isn't valid any more. Ask the organizer for a new one.";
    case 'api_unreachable':
      return 'Leash is unreachable right now. Try again in a moment.';
    case 'rate_limited':
      return 'Too many attempts. Wait a minute and try again.';
    default:
      return result.message;
  }
}

function rejectedInWallet(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'UserRejectedRequestError' || /reject|denied/i.test(error.message))
  );
}

function formatTime(iso: string): string {
  return `${iso.slice(0, 16).replace('T', ' ')} UTC`;
}

export function ParticipantFlow(props: {
  token: string;
  view: ParticipantView;
  githubReady: boolean;
}) {
  return (
    <WalletProviders>
      <Flow {...props} />
    </WalletProviders>
  );
}

function Flow({
  token,
  view,
  githubReady,
}: {
  token: string;
  view: ParticipantView;
  githubReady: boolean;
}) {
  const [proof, setProof] = useState<{ challenge_id: string; message: string } | null>(null);
  const [sig, setSig] = useState('');
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending: connecting, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const [outcomes, setOutcomes] = useState<Partial<Record<CheckName, CheckOutcome>>>({});
  const [notices, setNotices] = useState<Partial<Record<ParticipantStep, Notice | null>>>({});
  const [busy, setBusy] = useState<ParticipantStep | null>(null);

  const open = view.state === 'participant_action_required';
  const closed = view.state === 'participant_action_required' ? null : closedMessage(view.state);
  const steps = participantSteps.filter(
    (name) =>
      view.checks.includes(name) && !(name === 'agent_control' && view.action === 'provision'),
  );
  const isDone = (step: ParticipantStep) => !view.remaining.includes(step);
  const consentDone = !steps.includes('operator_consent') || isDone('operator_consent');

  const notify = (step: ParticipantStep, notice: Notice | null) => {
    if (notice?.tone === 'error') bubble(notice.text);
    setNotices((current) => ({ ...current, [step]: notice }));
  };

  async function run(step: ParticipantStep, action: () => Promise<void>) {
    setBusy(step);
    notify(step, null);
    try {
      await action();
    } catch (error) {
      notify(step, {
        tone: 'error',
        text: rejectedInWallet(error)
          ? 'You declined in your wallet. Nothing was sent.'
          : 'Something went wrong. Try again.',
      });
    } finally {
      setBusy(null);
    }
  }

  function settle(
    step: ParticipantStep,
    result: ApiResult<{ check: CheckOutcome }>,
    failedText: string,
  ) {
    if (!result.ok) return notify(step, { tone: 'error', text: explain(result) });
    setOutcomes((current) => ({ ...current, [step]: result.data.check }));
    notify(step, outcomeMessage(result.data.check, failedText));
    router.refresh();
  }

  const signConsent = () =>
    run('operator_consent', async () => {
      const signature = await signMessageAsync({ message: view.consent_statement });
      settle(
        'operator_consent',
        await submitConsent(token, view.consent_statement, signature),
        "Leash couldn't verify that signature. Sign again with the wallet you connected.",
      );
    });

  const proveWallet = () =>
    run('agent_wallet_control', async () => {
      if (!address) return;
      const challenge = await requestWalletChallenge(token, address);
      if (!challenge.ok)
        return notify('agent_wallet_control', { tone: 'error', text: explain(challenge) });
      const signature = await signMessageAsync({ message: challenge.data.message });
      settle(
        'agent_wallet_control',
        await submitWalletSignature(token, challenge.data.challenge_id, signature),
        "The signature didn't match the connected wallet. Request a new challenge and sign again.",
      );
    });

  const nextAction = (step: ParticipantStep): string => {
    const failed = outcomes[step]?.result === 'failed';
    switch (step) {
      case 'operator_consent':
        return 'Connect your wallet and sign the consent statement.';
      case 'github_access':
        return failed
          ? `Install the Leash GitHub App again and select ${view.resource_scope.repo}.`
          : `Install the Leash GitHub App on ${view.resource_scope.repo} (read-only).`;
      case 'agent_wallet_control':
        return "Connect the agent's wallet and sign a one-time challenge.";
      case 'agent_control':
        return 'Sign the one-time message with the existing agent.';
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold">What&apos;s left</h2>
        {closed ? (
          <p
            className={`mt-3 ${closed.tone === 'attention' ? 'font-medium text-amber-800' : ''}`}
            role={closed.tone === 'attention' ? 'alert' : 'status'}
          >
            {closed.text}
          </p>
        ) : view.remaining.length ? (
          <ol className="mt-3 list-decimal space-y-1 pl-5" aria-label="Remaining actions">
            {view.remaining.map((step) => (
              <li key={step}>{nextAction(step as ParticipantStep)}</li>
            ))}
          </ol>
        ) : (
          <p className="mt-3">Nothing. Leash is about to start.</p>
        )}
      </section>

      <Card title="Connect your wallet" done={isConnected} keepOpen>
        <p className="text-sm text-gray-600">
          Your wallet identifies you as the agent&apos;s operator. Leash never asks for your keys.
        </p>
        {isConnected ? (
          <div className="mt-3 flex items-center gap-3">
            <code className="rounded bg-gray-100 px-2 py-1 text-sm">{address}</code>
            <button className="text-sm underline" onClick={() => disconnect()}>
              Disconnect
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {connectors.map((connector) => (
              <Button
                key={connector.uid}
                disabled={connecting}
                onClick={() => connect({ connector })}
              >
                Connect browser wallet
              </Button>
            ))}
            {connectError ? (
              <ErrorBubble
                text={
                  rejectedInWallet(connectError)
                    ? 'You declined the connection.'
                    : 'No browser wallet was found. Install one, such as MetaMask, and reload.'
                }
              />
            ) : null}
          </div>
        )}
      </Card>

      {steps.includes('operator_consent') ? (
        <Card
          title={checkLabels.operator_consent}
          done={isDone('operator_consent')}
          notice={notices.operator_consent}
        >
          <p className="text-sm text-gray-600">
            Read the statement below. Signing it lets Leash set up a read-only agent for this
            request and share its check results with the organizer. It does not approve any
            transaction or public listing.
          </p>
          <pre className="mt-3 max-h-64 overflow-auto rounded bg-gray-50 p-3 text-xs whitespace-pre-wrap">
            {view.consent_statement}
          </pre>
          {!isDone('operator_consent') && open ? (
            <div className="mt-3 flex gap-2">
              <Button disabled={!isConnected || busy !== null} onClick={signConsent}>
                {busy === 'operator_consent' ? 'Waiting for your wallet…' : 'Sign and agree'}
              </Button>
              <button
                className="px-3 text-sm underline"
                onClick={() =>
                  notify('operator_consent', {
                    tone: 'info',
                    text: 'You declined. Nothing was sent to the organizer. To continue later, open this link again and sign.',
                  })
                }
              >
                Decline
              </button>
            </div>
          ) : null}
        </Card>
      ) : null}

      {consentDone &&
        (['publication', 'account_policy'] as const).map((purpose) =>
          view.checks.includes(purpose === 'publication' ? 'ens_binding' : 'account_policy') ? (
            <ChainApproval
              key={purpose + (address ?? '') + token}
              purpose={purpose}
              token={token}
              requestId={view.request_id}
              address={address}
            />
          ) : null,
        )}

      {isDone('operator_consent') && view.revocation_statement && (
        <details className="card">
          <summary>Withdraw operator consent</summary>
          <p>
            This stops new Leash operations for this request. Published chain history remains
            public. The organizer can revoke the receipt permission separately.
          </p>
          <pre className="whitespace-pre-wrap break-all">{view.revocation_statement}</pre>
          <button
            type="button"
            className="btn"
            disabled={!isConnected || busy !== null}
            onClick={() =>
              void run('operator_consent', async () => {
                const statement = view.revocation_statement!;
                const signature = await signMessageAsync({ message: statement });
                const result = await withdrawConsent(token, statement, signature);
                if (!result.ok)
                  return notify('operator_consent', { tone: 'error', text: explain(result) });
                bubble('Operator consent withdrawn.');
                router.refresh();
              })
            }
          >
            Sign withdrawal
          </button>
        </details>
      )}

      {steps.includes('github_access') ? (
        <Card
          title={checkLabels.github_access}
          done={isDone('github_access')}
          notice={notices.github_access}
        >
          <p className="text-sm text-gray-600">
            Install the Leash GitHub App on <strong>{view.resource_scope.repo}</strong> only. It can
            read the repository&apos;s contents and nothing else.
          </p>
          {!isDone('github_access') && open ? (
            githubReady ? (
              <form
                action={async () => {
                  const r = await startGithubInstall(token);
                  notify('github_access', { tone: 'error', text: r.error });
                }}
              >
                <button className="btn black" disabled={!consentDone || busy !== null}>
                  Install the Leash GitHub App
                </button>
              </form>
            ) : (
              <p>The GitHub App is not configured on this server.</p>
            )
          ) : null}
          {!consentDone && open ? <Blocked /> : null}
        </Card>
      ) : null}

      {steps.includes('agent_wallet_control') ? (
        <Card
          title={checkLabels.agent_wallet_control}
          done={isDone('agent_wallet_control')}
          notice={notices.agent_wallet_control}
        >
          <p className="text-sm text-gray-600">
            Connect the wallet the agent will use, then sign a one-time challenge. Signing costs
            nothing and sends no transaction.
          </p>
          {!isDone('agent_wallet_control') && open ? (
            <div className="mt-3">
              <Button
                disabled={!isConnected || !consentDone || busy !== null}
                onClick={proveWallet}
              >
                {busy === 'agent_wallet_control'
                  ? 'Waiting for your wallet…'
                  : 'Sign the wallet challenge'}
              </Button>
            </div>
          ) : null}
          {!consentDone && open ? <Blocked /> : null}
        </Card>
      ) : null}

      {steps.includes('agent_control') ? (
        <Card title={checkLabels.agent_control} done={isDone('agent_control')}>
          {open && (
            <>
              <Button
                disabled={!consentDone || busy !== null}
                onClick={() =>
                  void run('agent_control', async () => {
                    const r = await getAgentChallenge(token);
                    if (r.ok) {
                      setProof(r.data);
                      setSig('');
                    } else bubble(explain(r));
                  })
                }
              >
                Get agent challenge
              </Button>
              {proof && (
                <>
                  <pre>{proof.message}</pre>
                  <label>
                    Agent signature
                    <input className="wide" value={sig} onChange={(e) => setSig(e.target.value)} />
                  </label>
                  <Button
                    disabled={!sig || busy !== null}
                    onClick={() =>
                      void run('agent_control', async () =>
                        settle(
                          'agent_control',
                          await verifyAgent(token, proof.challenge_id, sig),
                          'Agent control was not verified.',
                        ),
                      )
                    }
                  >
                    Verify signature
                  </Button>
                </>
              )}
            </>
          )}
        </Card>
      ) : null}

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold">What the organizer asked Leash to check</h2>
        <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
          {view.checks.map((check) => (
            <li key={check}>• {checkLabels[check]}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-gray-500">Deadline: {formatTime(view.deadline)}</p>
      </section>
    </div>
  );
}

function Card(props: {
  title: string;
  done: boolean;
  notice?: Notice | null | undefined;
  /** Keep the body visible once done, e.g. to show the connected wallet. */
  keepOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{props.title}</h2>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            props.done ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
          }`}
        >
          {props.done ? 'Done' : 'To do'}
        </span>
      </div>
      {props.done && !props.keepOpen ? null : <div className="mt-2">{props.children}</div>}
      {props.notice ? (
        <p
          role={props.notice.tone === 'error' ? 'alert' : 'status'}
          className={`mt-3 text-sm ${props.notice.tone === 'error' ? 'text-red-700' : 'text-gray-700'}`}
        >
          {props.notice.text}
        </p>
      ) : null}
    </section>
  );
}

function Blocked() {
  return <p className="mt-2 text-xs text-gray-500">Agree to the request first.</p>;
}

function Button(props: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      className={`rounded-md px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
        props.variant === 'secondary'
          ? 'border border-gray-300 bg-white text-gray-900 hover:bg-gray-50'
          : 'bg-gray-900 text-white hover:bg-gray-700'
      }`}
    >
      {props.children}
    </button>
  );
}
