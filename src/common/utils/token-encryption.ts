import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

// AES-256-GCM dengan kunci 32 byte (64 hex) dari TOKEN_ENCRYPTION_KEY.
// Format output: base64(iv):base64(authTag):base64(ciphertext)
export class TokenEncryption {
  private static getKey(): Buffer {
    const key = process.env.TOKEN_ENCRYPTION_KEY;
    if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
      throw new Error('TOKEN_ENCRYPTION_KEY harus 64 karakter hexadecimal');
    }
    return Buffer.from(key, 'hex');
  }

  static encrypt(value: string): string {
    if (typeof value !== 'string' || !value.length) {
      throw new Error('Token value tidak boleh kosong');
    }
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':');
  }

  static decrypt(value: string): string {
    if (typeof value !== 'string') {
      throw new Error('Encrypted token tidak valid');
    }
    const parts = value.split(':');
    if (parts.length !== 3) {
      throw new Error('Format encrypted token tidak valid');
    }
    const [ivEncoded, tagEncoded, encryptedEncoded] = parts;
    const iv = Buffer.from(ivEncoded, 'base64');
    const authTag = Buffer.from(tagEncoded, 'base64');
    const encrypted = Buffer.from(encryptedEncoded, 'base64');
    if (iv.length !== 12) throw new Error('IV tidak valid');
    if (authTag.length !== 16) throw new Error('Auth tag tidak valid');
    if (!encrypted.length) throw new Error('Payload ciphertext kosong');
    const decipher = createDecipheriv('aes-256-gcm', this.getKey(), iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  static isEncrypted(value: string): boolean {
    const parts = value.split(':');
    if (parts.length !== 3) return false;
    try {
      const iv = Buffer.from(parts[0], 'base64');
      const authTag = Buffer.from(parts[1], 'base64');
      const encrypted = Buffer.from(parts[2], 'base64');
      return iv.length === 12 && authTag.length === 16 && encrypted.length > 0;
    } catch {
      return false;
    }
  }
}
