import fs from 'fs';
import { parseSync } from '@swc/core';

export interface ParsedFile {
  filePath: string;
  isClient: boolean;
  imports: string[];
}

export function parseFile(filePath: string): ParsedFile {
  const code = fs.readFileSync(filePath, 'utf-8');
  
  let ast;
  try {
    ast = parseSync(code, {
      syntax: "typescript",
      tsx: true,
      target: "es2022",
    });
  } catch (e) {
    // If parsing fails (e.g. syntax error), return empty
    return { filePath, isClient: false, imports: [] };
  }
  
  let isClient = false;
  
  // React requires "use client" to be at the top level, 
  // before any imports or exports, possibly after other string literals (like "use strict").
  for (const stmt of ast.body) {
    if (stmt.type === 'ExpressionStatement' && stmt.expression.type === 'StringLiteral') {
      if (stmt.expression.value === 'use client') {
        isClient = true;
        break;
      }
    } else {
      // Directives must be at the top. If we hit a non-string literal, stop checking.
      break;
    }
  }

  const imports = new Set<string>();

  const stack: unknown[] = [ast];

  while (stack.length > 0) {
    const raw = stack.pop();
    if (!raw || typeof raw !== 'object') continue;
    const node = raw as Record<string, unknown>;

    if (
      node.type === 'ImportDeclaration' ||
      node.type === 'ExportAllDeclaration' ||
      (node.type === 'ExportNamedDeclaration' && node.source)
    ) {
      const source = node.source as Record<string, unknown> | undefined;
      if (source && typeof source.value === 'string') {
        imports.add(source.value);
      }
    } else if (node.type === 'CallExpression') {
      const callee = node.callee as Record<string, unknown> | undefined;
      const args = node.arguments as Array<Record<string, unknown>> | undefined;
      if (callee && callee.type === 'Import' && Array.isArray(args) && args.length > 0) {
        const arg = args[0]?.expression as Record<string, unknown> | undefined;
        if (arg && arg.type === 'StringLiteral' && typeof arg.value === 'string') {
          imports.add(arg.value);
        }
      }
    }

    for (const key in node) {
      const val = node[key];
      if (Array.isArray(val)) {
        for (let i = val.length - 1; i >= 0; i--) {
          stack.push(val[i]);
        }
      } else if (val && typeof val === 'object') {
        stack.push(val);
      }
    }
  }

  return { filePath, isClient, imports: Array.from(imports) };
}
