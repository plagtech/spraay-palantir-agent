# 💧 Spraay × Palantir Foundry — Multi-MCP Agent Payments

> **Give Palantir AIP agents a payment layer.** This reference implementation shows how AI agents running on Palantir Foundry can execute batch crypto payments through [Spraay Protocol](https://gateway.spraay.app) using the Model Context Protocol (MCP).

[![x402](https://img.shields.io/badge/protocol-x402-blue)](https://www.x402.org)
[![MCP](https://img.shields.io/badge/MCP-compatible-green)](https://modelcontextprotocol.io)
[![Palantir](https://img.shields.io/badge/Palantir-Foundry-black)](https://www.palantir.com/docs/foundry/)
[![Chains](https://img.shields.io/badge/chains-13+-orange)](#supported-chains)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## The Problem

Palantir AIP agents can read enterprise data, make decisions, and trigger ontology actions — but when the decision is **"send money,"** there's no native payment rail. Enterprises running payroll, vendor settlements, or supply chain disbursements in Foundry today rely on manual handoffs to legacy payment systems.

## The Solution

Wire two MCP servers together:

| Server | Role | Handles |
|--------|------|---------|
| **Palantir OMCP** | Data & decisions | Read ontology objects, execute actions, query functions |
| **Spraay MCP** | Payment execution | Batch USDC/token transfers across 13+ chains via x402 |

An AIP agent reads payroll records from the Foundry ontology → determines who needs to be paid → calls Spraay's MCP server to settle in a single batch transaction → writes the tx confirmation back to the ontology.

```
┌─────────────────────────────────────────────────────────┐
│                    AI Agent (Claude, GPT, etc.)          │
│                                                         │
│   "Pay all approved invoices from Q2"                   │
└────────────┬──────────────────────────┬─────────────────┘
             │                          │
             ▼                          ▼
┌────────────────────┐    ┌──────────────────────────┐
│  Palantir OMCP     │    │  Spraay MCP              │
│                    │    │                          │
│  • Read invoices   │    │  • Batch payment         │
│  • Query approvals │    │  • Multi-chain settle    │
│  • Write receipts  │    │  • x402 micropayments    │
│  • Audit trail     │    │  • 115 paid endpoints    │
└────────────────────┘    └──────────────────────────┘
         │                          │
         ▼                          ▼
┌────────────────────┐    ┌──────────────────────────┐
│  Foundry Ontology  │    │  On-chain settlement     │
│  (source of truth) │    │  (Base, Ethereum, etc.)  │
└────────────────────┘    └──────────────────────────┘
```

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Add your Foundry token and Spraay gateway URL
```

### 3. Configure MCP servers

Use the provided `mcp-config.json` to wire both servers into your agent's MCP client:

```json
{
  "mcpServers": {
    "palantir-omcp": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "palantir-mcp", "--foundry-api-url", "https://<enrollment>.palantirfoundry.com"],
      "env": {
        "FOUNDRY_TOKEN": "<your-foundry-token>"
      }
    },
    "spraay-x402": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@plagtech/spraay-x402-mcp"],
      "env": {
        "SPRAAY_GATEWAY_URL": "https://gateway.spraay.app"
      }
    }
  }
}
```

### 4. Run an example

```bash
# Batch payroll settlement
npx ts-node examples/batch-payroll.ts

# Vendor invoice payment
npx ts-node examples/vendor-settlement.ts

# Supply chain disbursement
npx ts-node examples/supply-chain-payment.ts
```

## Examples

### Batch Payroll

Reads employee payment records from the Foundry ontology, groups them by chain, and executes batch USDC transfers:

```typescript
// Agent reads approved payroll from Palantir OMCP
const payroll = await omcp.searchObjects("PayrollRecord", {
  filter: { status: "approved", period: "2026-Q2" }
});

// Agent calls Spraay MCP to settle
const result = await spraay.batchPayment({
  chain: "base",
  token: "USDC",
  recipients: payroll.map(r => ({
    address: r.walletAddress,
    amount: r.netPay
  }))
});

// Agent writes tx hash back to ontology
await omcp.executeAction("RecordPayrollSettlement", {
  txHash: result.transactionHash,
  settledAt: new Date().toISOString(),
  recordIds: payroll.map(r => r.id)
});
```

### Vendor Settlement

Queries open invoices, matches against budget approvals, and settles across multiple chains based on vendor preferences:

```typescript
const invoices = await omcp.searchObjects("Invoice", {
  filter: { status: "approved", dueWithin: 30 }
});

// Group by vendor's preferred chain
const byChain = groupBy(invoices, i => i.vendor.preferredChain);

for (const [chain, batch] of Object.entries(byChain)) {
  const result = await spraay.batchPayment({
    chain,
    token: "USDC",
    recipients: batch.map(i => ({
      address: i.vendor.walletAddress,
      amount: i.totalAmount
    }))
  });

  await omcp.executeAction("RecordInvoicePayment", {
    invoiceIds: batch.map(i => i.id),
    txHash: result.transactionHash,
    chain,
    settledAt: new Date().toISOString()
  });
}
```

## Supported Chains

Spraay's gateway supports batch payments across 13+ chains:

| Chain | Token | Status |
|-------|-------|--------|
| Base | USDC | ✅ Live |
| Ethereum | USDC, USDT | ✅ Live |
| Polygon | USDC | ✅ Live |
| Solana | USDC | ✅ Live |
| Arbitrum | USDC | ✅ Live |
| Optimism | USDC | ✅ Live |
| BNB Chain | USDC | ✅ Live |
| Avalanche | USDC | ✅ Live |
| Stellar | USDC | ✅ Live |
| XRP Ledger | XRP | ✅ Live |
| Bitcoin | BTC | ✅ Live |
| Stacks | STX | ✅ Live |
| Unichain | USDC | ✅ Live |

## Architecture

See [docs/architecture.md](docs/architecture.md) for the full technical breakdown of the multi-MCP agent pattern.

### Why Multi-MCP?

Palantir's own documentation endorses this pattern:

> *Developers can combine multiple MCP servers to build richer agent capabilities. For example, an agent can use Perplexity MCP for web search alongside Ontology MCP for reading and writing ontology data.*
> — [Palantir OMCP Docs](https://www.palantir.com/docs/foundry/ontology-mcp/example-mcp-workflows/)

Spraay fills the same slot for **payments** that Perplexity fills for **search** — an external capability the ontology doesn't have natively.

## How It Works

1. **Palantir OMCP** exposes ontology object types (invoices, payroll records, vendors) as MCP tools that the agent can search, read, and write to.

2. **Spraay MCP** exposes 120 tools including batch payments, token swaps, price feeds, and wallet management via the x402 payment protocol.

3. The **AI agent** (Claude, GPT, Gemini, or any MCP-compatible LLM) orchestrates between both servers — reading enterprise data from Foundry, making payment decisions, executing settlements through Spraay, and recording results back in the ontology.

4. **x402 protocol** handles the payment authorization. Each Spraay API call includes a USDC micropayment in the HTTP header, settled on-chain. No API keys, no invoices, no billing cycles.

## Related Projects

This integration builds on Spraay's existing presence across the AI agent ecosystem:

| Framework | Integration | Status |
|-----------|------------|--------|
| [Google ADK](https://github.com/google/adk-python) | Spraay payment tools | ✅ Merged |
| [AWS Strands](https://github.com/strands-agents/sdk-python) | Spraay agent tools | ✅ Merged |
| [Coinbase AgentKit](https://github.com/coinbase/agentkit) | x402 gateway | 🔄 Open PR |
| [LangChain](https://github.com/langchain-ai/langchain) | Payment toolkit | 🔄 Open PR |
| [AutoGPT](https://github.com/Significant-Gravitas/AutoGPT) | Gateway plugin | 🔄 Open PR |
| [NVIDIA NeMo](https://github.com/NVIDIA/NeMo-Agent-Toolkit-Examples) | Payment examples | 🔄 CI Testing |
| [CrewAI](https://github.com/crewAIInc/crewAI) | Batch payment tool | 🔄 Open PR |
| [Smithery MCP](https://smithery.ai) | 120 tools | ✅ Live |
| [CDP Bazaar](https://bazaar.coinbase.com) | x402 endpoints | ✅ Indexed |

## Spraay Protocol

💧 **Spraay** is multi-chain batch payment infrastructure and an x402 API gateway.

- **Gateway:** [gateway.spraay.app](https://gateway.spraay.app) (v3.8.1, 115 paid endpoints, 33 categories)
- **MCP Server:** [@plagtech/spraay-x402-mcp](https://smithery.ai) (120 tools on Smithery)
- **Protocol:** [x402](https://www.x402.org) — HTTP-native payments (pay-per-call via USDC in request headers)
- **Docs:** [docs.spraay.app](https://docs.spraay.app)

## License

MIT — see [LICENSE](LICENSE).

---

Built by [@lostpoet](https://github.com/plagtech) · [Twitter](https://twitter.com/Spraay_app) · [Farcaster](https://warpcast.com/plag)
