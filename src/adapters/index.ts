import { chatgptAdapter } from './chatgpt';
import { claudeAdapter } from './claude';
import type { SiteAdapter } from './types';

export type { SiteAdapter } from './types';
export * from './dom';

export function adapterFor(hostname: string): SiteAdapter | null {
  if (hostname === 'chatgpt.com' || hostname.endsWith('.chatgpt.com')) return chatgptAdapter;
  if (hostname === 'claude.ai' || hostname.endsWith('.claude.ai')) return claudeAdapter;
  return null;
}
