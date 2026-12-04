'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createConfig, http, WagmiProvider } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { sepolia } from 'wagmi/chains';
export function WalletProviders({ children }: { children: ReactNode }) {
  const [state] = useState(() => ({
    queryClient: new QueryClient(),
    config: createConfig({
      chains: [sepolia],
      connectors: [injected()],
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
