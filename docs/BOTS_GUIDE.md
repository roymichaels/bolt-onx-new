# UNDERGROUND Bots Guide

This document explains how third‑party bots can interact with the platform.

## Registering a Bot

Use `BotService.register(name, permissions)` to create a token stored under
`onx_bot_tokens` in GunDB. Permissions control allowed actions.

Example:

```ts
import { BotService } from '@/services/bots/BotService';
const token = await BotService.register('pollBot', ['post:create']);
```

## Authenticating

Bots authenticate with their token via REST or directly through `BotService`.

REST:

```bash
POST /bots/auth { "token": "..." }
```

## Posting as a Bot

Bots with `post:create` permission may create posts.

```bash
POST /bots/post { "token": "...", "content": "Hello" }
```

Or programmatically:

```ts
await BotService.post(token, 'Hello world');
```

## Example Handlers

Two example bots are provided under `bots/`:

- **pollBot.ts** – creates simple poll posts.
- **reminderBot.ts** – sends reminder messages.
