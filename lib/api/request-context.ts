import { AsyncLocalStorage } from "node:async_hooks";

type RequestContext = {
  requestId: string;
};

const storage = new AsyncLocalStorage<RequestContext>();

export const crearRequestId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export const ejecutarConRequestContext = <T>(
  requestId: string,
  accion: () => T
): T => storage.run({ requestId }, accion);

export const requestIdActual = () =>
  storage.getStore()?.requestId ?? crearRequestId();
