import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db, type User, type Session } from './db';

const SALT_ROUNDS = 10;
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: Omit<User, 'passwordHash'>;
}

function sanitizeUser(user: User): Omit<User, 'passwordHash'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash: _hash, ...safe } = user;
  return safe;
}

export async function register(
  username: string,
  password: string
): Promise<AuthResult> {
  const trimmed = username.trim().toLowerCase();

  if (!trimmed || trimmed.length < 3) {
    return { success: false, error: 'Username must be at least 3 characters.' };
  }

  if (!password || password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  const existing = await db.users.where('username').equals(trimmed).first();
  if (existing) {
    return { success: false, error: 'Username is already taken.' };
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const now = Date.now();

  const user: User = {
    id: uuidv4(),
    username: trimmed,
    passwordHash,
    createdAt: now,
    updatedAt: now,
    syncedAt: null,
  };

  await db.users.add(user);

  return { success: true, user: sanitizeUser(user) };
}

export async function login(
  username: string,
  password: string
): Promise<AuthResult> {
  const trimmed = username.trim().toLowerCase();

  const user = await db.users.where('username').equals(trimmed).first();
  if (!user) {
    return { success: false, error: 'Invalid username or password.' };
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return { success: false, error: 'Invalid username or password.' };
  }

  // Create a session
  const session: Session = {
    id: uuidv4(),
    userId: user.id,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };

  // Remove any old sessions for this user, then add a new one
  await db.sessions.where('userId').equals(user.id).delete();
  await db.sessions.add(session);

  return { success: true, user: sanitizeUser(user) };
}

export async function logout(userId: string): Promise<void> {
  await db.sessions.where('userId').equals(userId).delete();
}

export async function getActiveSession(): Promise<{
  session: Session;
  user: Omit<User, 'passwordHash'>;
} | null> {
  const sessions = await db.sessions.toArray();
  const now = Date.now();

  for (const session of sessions) {
    if (session.expiresAt > now) {
      const user = await db.users.get(session.userId);
      if (user) {
        return { session, user: sanitizeUser(user) };
      }
    }
    // Clean up expired session
    await db.sessions.delete(session.id);
  }

  return null;
}
