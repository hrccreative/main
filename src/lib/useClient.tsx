import { createContext, useContext } from 'react';
import type { Client } from './types';

export const ClientCtx = createContext<{ client: Client; reload: () => void } | null>(null);

export function useClient() {
  const c = useContext(ClientCtx);
  if (!c) throw new Error('useClient must be inside a client portal');
  return c;
}
