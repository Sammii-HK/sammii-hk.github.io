---
title: 'What an MCP server scaffolder should decide for you'
description: 'init-mcp-server is a small CLI I published on npm. What its template decides for a new MCP server, why, and the two places where its words got ahead of its code.'
date: '2026-12-10T09:00:00+00:00'
tags:
  - mcp
  - typescript
  - tooling
draft: false
---

The first half hour of a new MCP server looks much the same each time. A package file, a TypeScript config, the SDK, a transport, one tool to prove the client can see it. None of it is the interesting part, and all of it can be done slightly wrong in a way that costs an evening later.

init-mcp-server is the CLI I published on npm to make those decisions once. This is what its template decides, and why a scaffold should decide those things rather than leave them to you.

## It asks three questions

The CLI asks for a project name, a description, and which example tools to include. A name typed at the prompt is checked for lowercase letters, numbers and hyphens. Two examples are selected by default and two are optional.

Then it writes the project, installs dependencies with pnpm if it is available and npm if not, and makes a first git commit, skipping that step quietly if git is missing or the commit fails. It refuses to write into a folder that already exists. That last one matters most in any generator: it should never overwrite something you made.

## One entry file, tools in their own files

The generated entry file does three things. It creates the server with the project's name and a starting version, it registers the tools, and it connects a stdio transport. Each example lives in its own file in a tools folder and exports one register function that takes the server. The entry file imports and calls only the tools you picked.

Adding a tool means one new file and a register call in the entry file. The entry file stays a list you can read at a glance, and each example can be read, changed or deleted without touching the others. Tools are the unit of an MCP server, so the file structure should follow them.

## Typed inputs, described inputs

The project compiles in strict mode, and every example tool with parameters defines them with a Zod schema. The calculator's add and multiply tools take two numbers, each with a description. The summarise tool shows an optional parameter with a default.

The descriptions are not decoration. They travel with the tool definition to the client, so they are what a model reads when it decides how to call the tool. A schema with good descriptions is validation and documentation at once, and a scaffold that shows that in its examples teaches it better than any section of a readme.

Every handler returns the same shape: a list of text content. The notes example keeps its notes in a map inside the server process, which makes one more thing visible early: state in an MCP server lasts only as long as the process does.

## Build config, decided once

The generated package is an ES module. It builds with the TypeScript compiler into a dist folder, starts by running the compiled file with node, and has a dev script that runs the TypeScript source directly with tsx. The only runtime dependencies are the MCP SDK and Zod.

The generated gitignore covers node modules, the build output and a .env file. That matters more than it looks, because the scaffold makes a first commit straight away. Secrets need to be ignored before that commit, not after it.

When it finishes, the CLI prints the next commands and a config snippet for Claude Code with the absolute path to the built server, and the generated readme carries snippets for Claude Code and the desktop app. Wiring the server into a client is the step between scaffolding and a working tool call, so the scaffold writes it out.

The CLI itself is built with tsup into a single file, with two runtime dependencies for the prompts and the terminal colours.

## Where the words got ahead of the code

In two places the words promise more than the generated code does.

- The prompt describes the notes example as a resource provider and the summarise example as a prompt template. Both generate tools. The template does not generate resources or prompts at all.
- The readme says dev mode reloads automatically. The dev script runs the source without watching for changes.

Neither breaks a project. But a scaffold is documentation as much as code, and its labels may be the first thing someone learns about MCP from it. If the label says resource and the file registers a tool, the scaffold has taught the wrong thing.

It also stops short of some decisions: there is no transport other than stdio, no tests and no auth, so a server that needs those still starts from a blank page for them.

## What I take from it

- Decide the boring things once: module format, strict types, build and dev scripts.
- Keep tools in their own files, registered from one entry point.
- Describe every input in its schema, because the description is what the model reads.
- Ignore secrets before the first commit, not after.
- Never overwrite an existing folder.
- Make every label match what actually gets generated.

The source is on GitHub: [github.com/Sammii-HK/create-mcp-server](https://github.com/Sammii-HK/create-mcp-server)
