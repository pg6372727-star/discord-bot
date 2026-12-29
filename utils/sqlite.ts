import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface SqliteMigration {
    version: number;
    name: string;
    sql: string;
}

export type SqliteDatabase = DatabaseSync;

let database: DatabaseSync | null = null;

function resolveDatabasePath(configuredPath = process.env.SQLITE_PATH): string {
    const filePath = configuredPath?.trim() || './data/kaaju.sqlite';
    if (filePath === ':memory:') return filePath;
    return isAbsolute(filePath) ? filePath : resolve(process.cwd(), filePath);
}

export function createDatabase(filePath = resolveDatabasePath()): DatabaseSync {
    if (filePath !== ':memory:') {
        mkdirSync(dirname(filePath), { recursive: true });
    }

    const db = new DatabaseSync(filePath, { timeout: 5000 });
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA busy_timeout = 5000;');

    if (filePath !== ':memory:') {
        db.exec('PRAGMA journal_mode = WAL;');
        db.exec('PRAGMA synchronous = NORMAL;');
    }

    return db;
}

/**
 * Returns the process-wide SQLite connection.
 * The connection is deliberately lazy so importing modules does not create files.
 */
export function getDatabase(): DatabaseSync {
    if (!database) database = createDatabase();
    return database;
}

/**
 * Applies versioned SQL migrations once. Each migration is atomic.
 * Keep migrations append-only; never edit a migration after it has shipped.
 */
export function runMigrations(
    db: DatabaseSync,
    migrations: readonly SqliteMigration[] = [],
): void {
    db.exec(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
    `);

    const ordered = [...migrations].sort((a, b) => a.version - b.version);
    const seen = new Set<number>();

    for (const migration of ordered) {
        if (!Number.isInteger(migration.version) || migration.version < 1) {
            throw new Error(`Invalid SQLite migration version: ${migration.version}`);
        }
        if (seen.has(migration.version)) {
            throw new Error(`Duplicate SQLite migration version: ${migration.version}`);
        }
        if (!migration.name.trim() || !migration.sql.trim()) {
            throw new Error(`SQLite migration ${migration.version} must have a name and SQL`);
        }
        seen.add(migration.version);
    }

    const applied = db.prepare(
        'SELECT version FROM schema_migrations WHERE version = ?',
    );
    const record = db.prepare(
        'INSERT INTO schema_migrations (version, name) VALUES (?, ?)',
    );

    for (const migration of ordered) {
        if (applied.get(migration.version)) continue;

        db.exec('BEGIN IMMEDIATE;');
        try {
            db.exec(migration.sql);
            record.run(migration.version, migration.name);
            db.exec('COMMIT;');
        } catch (error) {
            db.exec('ROLLBACK;');
            throw new Error(
                `SQLite migration ${migration.version} (${migration.name}) failed: ${error instanceof Error ? error.message : String(error)}`,
                { cause: error },
            );
        }
    }

    applied.finalize();
    record.finalize();
}

/** Runs a synchronous group of database operations as one transaction. */
export function withTransaction<T>(db: DatabaseSync, operation: () => T): T {
    db.exec('BEGIN IMMEDIATE;');
    try {
        const result = operation();
        db.exec('COMMIT;');
        return result;
    } catch (error) {
        db.exec('ROLLBACK;');
        throw error;
    }
}

export function closeDatabase(): void {
    if (!database) return;
    database.close();
    database = null;
}
