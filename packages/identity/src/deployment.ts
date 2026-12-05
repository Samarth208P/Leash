import { SEPOLIA_CHAIN_ID } from './chain.js';

/** Reviewed public Sepolia deployments. No credentials or operational private keys. */
export const ONLEASH_SEPOLIA = {
  chainId: SEPOLIA_CHAIN_ID,
  parentName: 'onleash.eth',
  identityRegistry: '0x8004A818BFB912233c491871b3d84c89A494BD9e',
  owner: '0x2f35EBB0142Bf8195D599a46257D1dC9C6d49434',
  ethRegistry: '0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4',
  parentRegistry: '0xeCfD0d9b0387c46a08f98E8e15F7372A07DE7Eaa',
  resolver: '0xAC49EeFEa07120894BC8A5f42472183245f1305e',
  universalResolver: '0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe',
  factory: '0xda70306c98e97ece36f997a21368e53298572991',
  proxyLogic: '0xC41576B4B809B99CF0fF2e5B41b4F147cd9b6BDd',
  resolverImplementation: '0x115eb53f0c60696633855f90b138178fb40b2b2c',
  registryImplementation: '0x0822d199699f0a9d378617817a1439663234a126',
  parentExpiry: 1954075080n,
  registrationTransaction: '0xfa8a8dc4b1db2dcb9edc7c1b5c6174fa4c89847514d47af1575bb1eb27dd31cf',
} as const;
