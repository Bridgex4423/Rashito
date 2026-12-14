import type { ChainId } from "@/lib/types";

/**
 * The deployed RASH token contract, read by the /tokenomics page once you've
 * deployed it. Starts empty - see contracts/README.md ("RASH Token") for the
 * Hardhat deploy flow.
 */
export const OFFICIAL_TOKEN: { address: `0x${string}` | ""; chain: ChainId } = {
  address: "0xe323C9ddD36a9F9986599568d06a8d0E4a101206",
  chain: "bnb",
};

export const OFFICIAL_TOKEN_IS_LIVE = OFFICIAL_TOKEN.address.length > 0;
