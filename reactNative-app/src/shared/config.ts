export type ApiConfig = Readonly<{ base: string; timeoutMs: number }>;
const endpoint = /^https?:\/\/(?:[a-z0-9.-]+|\[[0-9a-f:]+\])(?::([0-9]{1,5}))?(?:\/[a-z0-9._~!$&'()*+,;=:%/-]*)?$/i;

export function resolveApiConfig(override: string | undefined, platform: string): ApiConfig | null {
  const value = override?.trim();
  if (!value) {
    return { base: platform === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080', timeoutMs: 12000 };
  }
  const match = endpoint.exec(value);
  if (!match || (match[1] && (Number(match[1]) < 1 || Number(match[1]) > 65535))) return null;
  return { base: value.replace(/\/+$/, ''), timeoutMs: 12000 };
}
