// Lightweight password helpers for the client-only demo setup.
// NOTE: For production, move hashing/verification to a secure backend with proper salting.

const textEncoder = new TextEncoder();

export const hashPassword = async (password: string): Promise<string> => {
  const data = textEncoder.encode(password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

export const isHashedPassword = (value?: string): boolean => {
  return !!value && /^[a-f0-9]{64}$/i.test(value);
};

