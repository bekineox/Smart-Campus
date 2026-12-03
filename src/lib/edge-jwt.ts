export interface VerifiedEdgeJwtPayload {
  sub?: string;
  email?: string;
  role?: string;
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

export type EdgeJwtVerifyResult =
  | { status: 'valid'; payload: VerifiedEdgeJwtPayload }
  | { status: 'expired'; payload: VerifiedEdgeJwtPayload }
  | { status: 'invalid' }
  | { status: 'unconfigured' };

function decodeBase64UrlToBytes(input: string): Uint8Array | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function decodeBase64UrlToJson<T>(input: string): T | null {
  const bytes = decodeBase64UrlToBytes(input);
  if (!bytes) return null;
  try {
    const text = new TextDecoder().decode(bytes);
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/**
 * Verifies an HS256 JWT in Edge Runtime using Web Crypto without importing Node-only modules.
 */
export async function verifyAccessTokenEdge(
  token: string,
  secret: string | undefined = process.env.JWT_SECRET
): Promise<EdgeJwtVerifyResult> {
  if (!secret) {
    return { status: 'unconfigured' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { status: 'invalid' };
  }

  const [headerPart, payloadPart, signaturePart] = parts;
  const header = decodeBase64UrlToJson<{ alg?: string; typ?: string }>(headerPart);
  if (!header || header.alg !== 'HS256') {
    return { status: 'invalid' };
  }

  const signatureBytes = decodeBase64UrlToBytes(signaturePart);
  if (!signatureBytes) {
    return { status: 'invalid' };
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return { status: 'unconfigured' };
  }

  const encoder = new TextEncoder();
  const key = await subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signingInput = encoder.encode(`${headerPart}.${payloadPart}`);
  const isSignatureValid = await subtle.verify(
    'HMAC',
    key,
    signatureBytes.buffer.slice(
      signatureBytes.byteOffset,
      signatureBytes.byteOffset + signatureBytes.byteLength
    ) as ArrayBuffer,
    signingInput
  );

  if (!isSignatureValid) {
    return { status: 'invalid' };
  }

  const payload = decodeBase64UrlToJson<VerifiedEdgeJwtPayload>(payloadPart);
  if (!payload || typeof payload !== 'object') {
    return { status: 'invalid' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === 'number' && payload.exp <= nowSeconds) {
    return { status: 'expired', payload };
  }

  return { status: 'valid', payload };
}
