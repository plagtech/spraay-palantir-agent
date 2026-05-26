# Architecture: Multi-MCP Agent Payments

## Overview

This document describes the architecture for adding a payment execution layer to Palantir AIP agents using Spraay Protocol's x402 gateway through the Model Context Protocol (MCP).

## The Multi-MCP Pattern

MCP allows AI agents to connect to multiple tool servers simultaneously. Each server exposes a set of capabilities the agent can invoke during its reasoning loop. Palantir's own documentation endorses this pattern for combining data access with external capabilities.

This integration uses two MCP servers:

```
Agent Loop
    │
    ├── Tool Call: search-PayrollRecord   ──→  Palantir OMCP Server
    │                                              │
    │                                              ▼
    │                                         Foundry Ontology
    │                                         (read approved records)
    │
    ├── Tool Call: spraay-batch-payment    ──→  Spraay MCP Server
    │                                              │
    │                                              ▼
    │                                         gateway.spraay.app
    │                                         (x402 settlement)
    │                                              │
    │                                              ▼
    │                                         On-chain tx
    │                                         (Base, Polygon, etc.)
    │
    └── Tool Call: execute-RecordPayment   ──→  Palantir OMCP Server
                                                   │
                                                   ▼
                                              Foundry Ontology
                                              (write tx receipt)
```

## Data Flow

### 1. Agent Reads Ontology (Palantir OMCP)

The agent queries ontology object types exposed by OMCP. These are enterprise data objects — payroll records, invoices, supply chain orders — with typed properties and governed access controls.

OMCP exposes these as MCP tools like:
- `search-osdk-PayrollRecord` — search with filters
- `get-osdk-PayrollRecord` — get by primary key
- `execute-osdk-RecordSettlement` — write-back action

### 2. Agent Decides What to Pay

The LLM processes the ontology data and determines:
- Which records are approved and ready for payment
- How to group by chain (based on recipient preferences)
- Whether balances are sufficient
- Any business rules (approval thresholds, daily limits)

This is pure LLM reasoning — no tool calls needed.

### 3. Agent Executes Payment (Spraay MCP)

The agent calls Spraay's MCP tools to settle:
- `spraay-batch-payment` — multi-recipient transfer
- `spraay-get-quote` — estimate gas/fees before settling
- `spraay-get-balance` — check sender balance

The x402 protocol handles payment authorization at the HTTP level. Each API call to gateway.spraay.app includes a USDC micropayment in the request header, settled on-chain. No API keys, no billing.

### 4. Agent Records Settlement (Palantir OMCP)

After settlement, the agent writes the transaction hash, timestamp, and settlement details back to the ontology via OMCP action types. This creates a complete audit trail within Foundry.

## Security Model

### Palantir Side
- OMCP uses application restrictions to limit which object types and actions the agent can access
- All ontology writes go through Foundry's governance controls
- OAuth 2.0 authentication with scoped tokens

### Spraay Side
- x402 protocol: payment authorization is cryptographic, not credential-based
- Each API call is individually paid — no standing access
- On-chain settlement provides immutable audit trail
- Batch payment contracts are verified on-chain

### Agent Side
- The agent has no persistent credentials beyond what's in mcp-config.json
- Each session is stateless
- Mock mode available for development/testing

## Deployment Options

### Option A: Desktop Agent (Development)
Wire both MCP servers into Claude Desktop, Cursor, or VS Code:
```json
{
  "mcpServers": {
    "palantir-omcp": { ... },
    "spraay-x402": { ... }
  }
}
```

### Option B: AIP Agent Studio (Production)
Deploy as an AIP Agent with:
- Ontology tools configured natively in Agent Studio
- Spraay called via External Function backed by a compute module

### Option C: Headless Agent (Automated)
Run as a cron job or event-triggered workflow:
- Agent framework (Google ADK, LangChain, CrewAI) connects to both MCP servers
- Triggered by ontology events (new approved invoices, payroll period close)
- Results written back to ontology automatically

## Ontology Schema Requirements

To use this integration, your Foundry ontology needs:

### Object Types
- Payment-eligible records (PayrollRecord, Invoice, SupplyChainOrder, etc.)
- Must include: recipient wallet address, amount, chain preference, approval status

### Action Types
- Settlement recording actions that accept: txHash, chain, amount, timestamp, record IDs
- These create the audit trail within Foundry

### Query Functions (Optional)
- Aggregation queries for settlement reporting
- Balance reconciliation between on-chain and ontology records
