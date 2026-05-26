/**
 * Mock Spraay MCP Client
 *
 * Simulates Spraay x402 gateway responses for development.
 * In production, these calls go through the real Spraay MCP
 * server (@plagtech/spraay-x402-mcp) connected to
 * gateway.spraay.app.
 *
 * The real gateway settles payments on-chain using the x402
 * protocol — each API call includes a USDC micropayment in
 * the HTTP header, no API keys needed.
 */

import type {
  SpraayClient,
  BatchPaymentRequest,
  BatchPaymentResult,
  PaymentQuote,
  BalanceResult,
  SupportedChain,
} from "./types";

// Simulated gas costs per chain (in USDC)
const GAS_ESTIMATES: Record<SupportedChain, number> = {
  base: 0.002,
  ethereum: 0.85,
  polygon: 0.005,
  solana: 0.001,
  arbitrum: 0.01,
  optimism: 0.008,
  bnb: 0.02,
  avalanche: 0.015,
  stellar: 0.0001,
  xrp: 0.0002,
  bitcoin: 1.5,
  stacks: 0.05,
  unichain: 0.003,
};

export function createMockSpraayClient(): SpraayClient {
  return {
    async batchPayment(
      request: BatchPaymentRequest
    ): Promise<BatchPaymentResult> {
      const totalAmount = request.recipients.reduce(
        (sum, r) => sum + r.amount,
        0
      );

      // Simulate processing delay
      await delay(500);

      const txHash = generateTxHash(request.chain);

      console.log(`[Spraay Mock] Batch payment executed:`);
      console.log(`  Chain: ${request.chain}`);
      console.log(`  Recipients: ${request.recipients.length}`);
      console.log(`  Total: $${totalAmount.toFixed(2)} ${request.token}`);
      console.log(`  Tx: ${txHash}`);

      return {
        transactionHash: txHash,
        chain: request.chain,
        totalAmount,
        recipientCount: request.recipients.length,
        status: "confirmed",
        blockNumber: Math.floor(Math.random() * 10000000) + 20000000,
        gasUsed: (
          GAS_ESTIMATES[request.chain] * request.recipients.length
        ).toFixed(6),
        timestamp: new Date().toISOString(),
      };
    },

    async getQuote(
      chain: SupportedChain,
      token: string,
      amount: number
    ): Promise<PaymentQuote> {
      return {
        chain,
        token,
        amount,
        estimatedGas: GAS_ESTIMATES[chain].toFixed(6),
        estimatedFee: GAS_ESTIMATES[chain] * 1.2,
        exchangeRate: token === "USDC" ? 1.0 : undefined,
      };
    },

    async getBalance(
      chain: SupportedChain,
      address: string
    ): Promise<BalanceResult> {
      return {
        chain,
        address,
        balance: "1000000.00",
        token: "USDC",
      };
    },
  };
}

function generateTxHash(chain: SupportedChain): string {
  const chars = "0123456789abcdef";
  let hash = "0x";
  for (let i = 0; i < 64; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
