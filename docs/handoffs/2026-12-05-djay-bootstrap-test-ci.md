# Identity: bootstrap test checks the reviewed bytes, not a fresh compile

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/31
Base: `main` at `502d7ca` (PR #25 merged)

## Significant change notice

None. Test-only change in `packages/identity/test`. No script, contract, API, env or database change. Sam: this is your area, so please review it.

## Summary

`Backend CI` on `main` has failed since PR #25 merged. It also failed on the PR's last commit, `6531bcc`. The cause is one test in `bootstrap-apply.test.mjs`.

The test fed `validateBootstrapPlan` the artifact that CI compiles with `forge build`. The validator requires that artifact's creation bytecode to hash exactly to the reviewed `creation_bytecode_keccak256`. CI's build hashes to `0x9be1…08cb`, while the reviewed value is `0x54e3…5413`.

- A build made with a different toolchain does not reproduce the reviewed bytes byte for byte, so this check cannot pass in CI.
- While the check failed, the test's tamper cases passed for the wrong reason: most plans threw at the bytecode check before the validator reached the field the case changes.

## Detailed work completed

`packages/identity/test/bootstrap-apply.test.mjs` now builds its artifact from reviewed bytes:

- **Creation bytecode:** the reviewed `deploy_receipt` calldata in `bootstrap-proposal.json`, minus its one ABI-encoded organizer argument. It hashes to the reviewed `0x54e3…5413`.
- **Runtime bytecode:** the new fixture `research-receipt-reviewed.json`.
  - It was read from the deployed receipt `0xFc72673D3D78BD929FccBAF3d6A32BC07D98303A` with `eth_getCode`.
  - The organizer immutable is zeroed at its three slots, the way a compiler artifact stores it.
  - With the organizer filled in, it hashes to the reviewed `expected_runtime_keccak256`, `0x3a49…2216`. The validator checks this on every run.
- **Source hash:** computed from `contracts/src/ResearchReceipt.sol`, so editing the source still fails validation.

Two new assertions show that a one-byte bytecode change and an edited source are each rejected.

The operator scripts are unchanged. `prepare-bootstrap` and `apply-bootstrap` still validate against the operator's own compiled artifact.

## Validation

- `node --test` on the bootstrap tests, with no `contracts/out`: 9 of 9 passed.
- Full `pnpm test`: all node test suites passed, and vitest reported 309 passed, with 73 real-database tests skipped.
- `pnpm lint` and Prettier: pass.

Not checked locally: `forge build`, because Foundry is not installed here. CI's result on this PR is the check.
