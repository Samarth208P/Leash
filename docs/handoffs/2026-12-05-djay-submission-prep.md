# Submission prep: feedback, video script and the rejection run

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/35
Base: `main` at `8fe1e3a` (PR #34 merged)

## Significant change notice

None. Documentation only. No transaction was signed or sent.

## Summary

Three items are left for the prizes. This prepares all three:

1. **Public rejected action:** checked read-only on Sepolia that it can run now. **Sam must sign it**, because the operational keys are encrypted to sam's Windows account (DPAPI). The steps are below.
2. **`FEEDBACK.md`:** rewritten from the live run. The Builder Feedback Form is still to submit.
3. **Video:** new script in [docs/demo-video-script.md](../demo-video-script.md). Recording and the ETHGlobal submission remain.

## Detailed work completed

**`FEEDBACK.md`**

- The old file said no live account existed. It now uses only recorded facts:
  - package versions;
  - the governed account and the receipt transaction;
  - gas per Bloxchain step, for example 76.7M to create the account, close to the SDK's 100M overlay.
- **Four suggestions:**
  - examples that show both the outer and the inner failure layers;
  - a minimal configuration example;
  - policy reads pinned to one block;
  - expected gas figures per network.
- It states that the rejection is fork-only so far, and that the form is not submitted.

**`README.md`:** links the live evidence page (https://onleash-pearl.vercel.app/evidence), which now responds with the allowed and "not run yet" cards.

**`docs/demo-video-script.md`** (new): a timed script of about 3:50 that uses the live pages, plus the steps after recording.

**`docs/demo-rehearsal.md`:** one stale sentence said there was no negative-test command. It now names `prove-rejection.mjs` and its two modes.

## Read-only rejection check (2026-12-05, about 23:00 IST)

`prove-rejection.mjs --prepare` ran against public Sepolia with inputs from `docs/deployments/onleash-qualified-agent.json`:

- `request_id` and `account`;
- the policy: operator, executor, broadcaster, recovery and receipt;
- `result_hash`.

Result: `prepared_unsigned`, with `signature_created: false`, `transaction_sent: false` and `maximumFeeWei` 0.016 test ETH. The prepare step had to pass these checks:

- the account policy reads back as verified;
- the research receipt reads back as verified;
- the forbidden target is the operator's own address, not a contract.

The proposal file was written outside the repository and not committed. It expires in 5 minutes, so sam must prepare a fresh one.

Note: the input's `policy` needs all five roles. Without `recovery`, the policy check fails immediately and the script prints only its generic stop message.

## Steps for sam

1. Write the input JSON with `request_id`, `account`, `policy` (`operator`, `executor`, `broadcaster`, `recovery`, `receipt`) and `result_hash`, all from the evidence file.
2. Run `node packages/identity/scripts/prove-rejection.mjs <input.json> <private-journal-dir> <prepared.json> --prepare`, then review the unsigned proposal.
3. Start the loopback wallet RPC with the executor and broadcaster roles (see [operational-wallet-rpc.md](../operational-wallet-rpc.md)). Then run the same command with `--broadcast` and a new output file. The journal directory must be outside the repository.
4. Publish the public fields of the result. Then set `rejected` in `apps/web/src/lib/chain-evidence.ts`, so the evidence page shows the mined rejection.

## Remaining for the user

- **Record the video:** after step 4, and right after refreshing the checks.
- **Submit the forms:** the Builder Feedback Form, then the ETHGlobal submission.
