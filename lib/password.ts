// lib/password.ts
// Provides secure password hashing and verification using bcrypt.
// Used for credential-based authentication flows.

import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

/**
 * Hashes a plain text password using bcrypt with a salt round of 10.
 * @param plainPassword - The raw password string to hash
 * @returns A promise that resolves to the hashed password string
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/**
 * Verifies a plain text password against a stored bcrypt hash.
 * Compares the provided password with the hash to determine if they match.
 * @param plainPassword - The raw password to check
 * @param hashedPassword - The stored bcrypt hash from the database
 * @returns A promise that resolves to true if the password matches the hash
 */
export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}
