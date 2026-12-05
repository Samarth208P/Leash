'use client';

import '@rainbow-me/rainbowkit/styles.css';
import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { connectorsForWallets, lightTheme, RainbowKitProvider } from '@rainbow-me/rainbowkit';
import {
  injectedWallet,
  metaMaskWallet,
  rainbowWallet,
  walletConnectWallet,
} from '@rainbow-me/rainbowkit/wallets';
import { createConfig, http, WagmiProvider } from 'wagmi';
import { sepolia } from 'wagmi/chains';

/**
 * Free WalletConnect (Reown) project ID, public by design. Without it, only wallets
 * injected into the browser are offered, because WalletConnect-based wallets need one.
 */
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID?.trim() ?? '';

export function walletGroups(id: string) {
  return id
    ? [
        { groupName: 'Browser', wallets: [injectedWallet] },
        {
          groupName: 'Mobile or desktop app',
          wallets: [metaMaskWallet, rainbowWallet, walletConnectWallet],
        },
      ]
    : [{ groupName: 'Browser', wallets: [injectedWallet] }];
}

/** The connect modal in the app's flat sticker style: black on white, no shadows or blur. */
const theme = (() => {
  const base = lightTheme({
    accentColor: '#000',
    accentColorForeground: '#fff',
    borderRadius: 'large',
    overlayBlur: 'none',
  });
  return {
    ...base,
    colors: {
      ...base.colors,
      modalBorder: '#000',
      modalBackdrop: 'rgba(0, 0, 0, 0.35)',
      generalBorder: '#000',
      actionButtonBorder: '#000',
      profileForeground: '#fff',
    },
    fonts: { body: "Inter, 'Segoe UI', Arial, sans-serif" },
    shadows: {
      connectButton: 'none',
      dialog: 'none',
      profileDetailsAction: 'none',
      selectedOption: 'none',
      selectedWallet: 'none',
      walletLogo: 'none',
    },
  };
})();

export function WalletProviders({ children }: { children: ReactNode }) {
  const [state] = useState(() => ({
    queryClient: new QueryClient(),
    config: createConfig({
      chains: [sepolia],
      connectors: connectorsForWallets(walletGroups(projectId), {
        appName: 'onleash',
        projectId,
      }),
      // No chain reads are made by this flow; signing happens in the wallet.
      transports: { [sepolia.id]: http() },
      ssr: true,
    }),
  }));
  return (
    <WagmiProvider config={state.config}>
      <QueryClientProvider client={state.queryClient}>
        <RainbowKitProvider theme={theme} modalSize="compact" initialChain={sepolia}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
