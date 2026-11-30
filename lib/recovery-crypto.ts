import { createHash, randomBytes } from "crypto";

/** 
 * Generates a batch of cryptographically random backup codes.
 * Format: XXXXX-XXXXX-XXXXX (base32-like, uppercase, unambiguous chars)
 */
export function generateBackupCodes(count = 8): string[] {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No I, O, 0, 1
    return Array.from({ length: count }, () => {
        const segment = () => {
            const bytes = randomBytes(5);
            let result = "";
            for (let i = 0; i < 5; i++) {
                result += alphabet[bytes[i] % alphabet.length];
            }
            return result;
        };
        return `${segment()}-${segment()}-${segment()}`;
    });
}

/**
 * Hashes a backup code for safe storage.
 * Uses SHA-256; backup codes are high-entropy so a fast hash is acceptable here,
 * but we normalise (strip dashes, uppercase) before hashing to be format-agnostic.
 */
export function hashBackupCode(code: string): string {
    const normalised = code.replace(/-/g, "").toUpperCase().trim();
    return createHash("sha256").update(normalised).digest("hex");
}

/**
 * Generates a secure temporary password for admin override.
 * Returns a 16-char alphanumeric string.
 */
export function generateTemporaryPassword(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    const bytes = randomBytes(16);
    return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}
