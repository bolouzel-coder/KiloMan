import Dexie, { type EntityTable } from 'dexie';

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
  syncedAt: number | null;
}

export interface Session {
  id: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

const db = new Dexie('KiloManDB') as Dexie & {
  users: EntityTable<User, 'id'>;
  sessions: EntityTable<Session, 'id'>;
};

db.version(1).stores({
  users: 'id, username',
  sessions: 'id, userId',
});

export { db };
