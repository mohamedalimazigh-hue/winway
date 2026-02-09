export function safeRequire<T = any>(moduleName: string): T | null {
  try {
    const req: any = (globalThis as any).require;
    if (typeof req === 'function') {
      return req(moduleName) as T;
    }
  } catch {}
  return null;
}
