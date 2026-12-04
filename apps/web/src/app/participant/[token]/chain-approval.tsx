'use client';

import { useState } from 'react';
import { useAccount } from 'wagmi';
import type { EIP1193Provider } from 'viem';
import type { z } from 'zod';
import type { Purpose, previewSchema } from '@/lib/participant/approval-schema';
import { previewApproval, acceptChainApproval } from './chain-actions';

export function ChainApproval({
  token,
  purpose,
  requestId,
  address,
}: {
  token: string;
  purpose: Purpose;
  requestId: string;
  address: string | undefined;
}) {
  const { connector } = useAccount();
  const [plan, setPlan] = useState<z.infer<typeof previewSchema>>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function review() {
    setBusy(true);
    setPlan(undefined);
    setMessage('');
    try {
      const r = await previewApproval(token, purpose);
      if (!r.ok) {
        setMessage(r.message);
        return;
      }
      const data = r.data.typed_data;
      if (
        r.data.purpose !== purpose ||
        data.primaryType !==
          (purpose === 'publication' ? 'PublicationApproval' : 'AccountPolicyApproval') ||
        data.message.requestId !== requestId ||
        data.message.operator.toLowerCase() !== address?.toLowerCase()
      ) {
        setMessage('Use the operator wallet that consented to this request.');
        return;
      }
      setPlan(r.data);
    } catch {
      setMessage('The approval preview is unavailable.');
    } finally {
      setBusy(false);
    }
  }
  async function sign() {
    if (!plan || !connector || !address || plan.accepted) return;
    setBusy(true);
    setMessage('');
    try {
      if (Number(plan.typed_data.message.expiresAt) * 1000 <= Date.now()) {
        setPlan(undefined);
        setMessage('This preview expired. Review it again.');
        return;
      }
      const provider = (await connector.getProvider()) as EIP1193Provider;
      const signature = await provider.request({
        method: 'eth_signTypedData_v4',
        params: [address as `0x${string}`, JSON.stringify(plan.typed_data)],
      });
      const result = await acceptChainApproval(token, purpose, signature);
      if (result.ok) setPlan({ ...plan, accepted: true });
      else {
        setPlan(undefined);
        setMessage(result.message);
      }
    } catch {
      setMessage('Approval was not confirmed. Review again to check its status.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card">
      <h2>
        {purpose === 'publication' ? 'Publish agent identity' : 'Approve account permissions'}
      </h2>
      <p>
        {purpose === 'publication'
          ? 'Review the fields that will become public on Sepolia.'
          : 'Review the account roles, receipt destination and permitted action.'}{' '}
        Signing records your approval. A separate transaction applies it.
      </p>
      <button type="button" className="btn" disabled={busy || !address} onClick={review}>
        Review details
      </button>
      {plan && (
        <>
          <pre className="mt-3 overflow-auto whitespace-pre-wrap break-all">
            {JSON.stringify(plan.preview, null, 2)}
          </pre>
          <p>
            Approval expires{' '}
            {new Date(Number(plan.typed_data.message.expiresAt) * 1000).toISOString()}.
          </p>
          {plan.accepted ? (
            <p role="status">Signature recorded.</p>
          ) : (
            <button type="button" className="btn black" disabled={busy} onClick={sign}>
              Sign this approval
            </button>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
