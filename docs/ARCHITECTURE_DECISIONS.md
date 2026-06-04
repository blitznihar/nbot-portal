# Architecture Decisions

## ADR-001: Master Agent Uses A2A Only

The Master Agent plans and validates requests, but it does not call databases or MCP tools directly. It invokes Specialized Agents through configured A2A task URLs.

## ADR-002: Specialized Agents Own Domain Access

New Business and Inforce own MongoDB-backed policy lookups. Commission owns MySQL-backed commission lookups. Forms owns the mock forms index.

## ADR-003: MCP Tools Are Independently Testable

Each Specialized Agent exposes MCP-style HTTP tool routes so domain tools can be exercised without the Master Agent or web portal.

## ADR-004: Seed Fallback Supports Local Tests

Agents prefer configured data stores, then fall back to checked-in seed files for tests and standalone local development.
