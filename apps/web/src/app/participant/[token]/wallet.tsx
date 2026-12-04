'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createConfig, http, WagmiProvider } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { sepolia } from 'wagmi/chains';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import type { EIP1193Provider, Hex } from 'viem';

/**
 * Mock mode only: an in-page wallet with a throwaway key, so the flow can be exercised in a browser
 * without a wallet extension. The key is random per page load, never stored, and never used for
 * anything but signing the mock's messages.
 */
function mockTestWallet(): EIP1193Provider {
  const account = privateKeyToAccount(generatePrivateKey());
  // Like a real wallet, expose no account until the participant connects.
  let authorized = false;
  const provider = {
    async request({ method, params }: { method: string; params?: unknown }) {
      switch (method) {
        case 'eth_requestAccounts':
          authorized = true;
          return [account.address];
        case 'eth_accounts':
          return authorized ? [account.address] : [];
        case 'eth_chainId':
          return `0x${sepolia.id.toString(16)}`;
        case 'wallet_requestPermissions':
          authorized = true;
          return [{ parentCapability: 'eth_accounts' }];
        case 'wallet_getPermissions':
          return authorized ? [{ parentCapability: 'eth_accounts' }] : [];
        case 'wallet_revokePermissions':
          authorized = false;
          return null;
        case 'wallet_switchEthereumChain':
          return null;
        case 'personal_sign': {
          const [message] = params as [Hex, string];
          return account.signMessage({ message: { raw: message } });
        }
        default:
          throw Object.assign(new Error(`Mock test wallet does not support ${method}`), {
            code: 4200,
          });
      }
    },
    on() {},
    removeListener() {},
  };
  return provider as unknown as EIP1193Provider;
}

export function WalletProviders({ mock, children }: { mock: boolean; children: ReactNode }) {
  const [state] = useState(() => ({
    queryClient: new QueryClient(),
    config: createConfig({
      chains: [sepolia],
      connectors: mock
        ? [
            injected({
              target: {
                id: 'leashMockTestWallet',
                name: 'Mock test wallet',
                provider: mockTestWallet(),
              },
              shimDisconnect: false,
            }),
          ]
        : [injected()],
      // No chain reads are made by this flow; signing happens in the wallet.
      transports: { [sepolia.id]: http() },
      ssr: true,
    }),
  }));
  return (
    <WagmiProvider config={state.config}>
      <QueryClientProvider client={state.queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
