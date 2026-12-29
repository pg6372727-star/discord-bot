import { DatabaseSync } from 'node:sqlite';
import { createDatabase, runMigrations, withTransaction } from '../../utils/sqlite';
import { SQLITE_MIGRATIONS } from '../../utils/sqliteMigrations';

describe('SQLite foundation', () => {
    let db: DatabaseSync;

    beforeEach(() => {
        db = createDatabase(':memory:');
    });

    afterEach(() => {
        db.close();
    });


    test('creates all 28 former MongoDB collections in SQLite', () => {
        runMigrations(db, SQLITE_MIGRATIONS);

        const rows = db.prepare(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
        ).all() as Array<{ name: string }>;
        const tables = rows.map(row => row.name).filter(name => name !== 'schema_migrations');

        expect(tables).toHaveLength(28);
        expect(tables).toContain('guilds');
        expect(tables).toContain('music_players');
        expect(tables).toContain('music_queues');
        expect(tables).toContain('tickets');
        expect(tables).toContain('wordle');

        const guildColumns = db.prepare('PRAGMA table_info(guilds)').all() as Array<{ name: string }>;
        expect(guildColumns.map(column => column.name)).toContain('warn_thresholds');
        expect(guildColumns.map(column => column.name)).toContain('level_roles');

        const indexes = db.prepare(
            "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_economy_leaderboard'",
        ).all();
        expect(indexes).toHaveLength(1);
    });

    test('applies each migration once in version order', () => {
        runMigrations(db, [
            {
                version: 2,
                name: 'second',
                sql: 'CREATE TABLE second_table (id INTEGER PRIMARY KEY);',
            },
            {
                version: 1,
                name: 'first',
                sql: 'CREATE TABLE first_table (id INTEGER PRIMARY KEY);',
            },
        ]);

        runMigrations(db, [
            {
                version: 1,
                name: 'first',
                sql: 'CREATE TABLE first_table (id INTEGER PRIMARY KEY);',
            },
            {
                version: 2,
                name: 'second',
                sql: 'CREATE TABLE second_table (id INTEGER PRIMARY KEY);',
            },
        ]);

        const rows = db.prepare(
            'SELECT version FROM schema_migrations ORDER BY version',
        ).all() as Array<{ version: number }>;

        expect(rows.map(row => row.version)).toEqual([1, 2]);
        expect(db.prepare(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'first_table'",
        ).get()).toBeDefined();
    });

    test('rolls back a failed migration completely', () => {
        expect(() => runMigrations(db, [{
            version: 1,
            name: 'broken',
            sql: [
                'CREATE TABLE should_rollback (id INTEGER PRIMARY KEY);',
                'INSERT INTO missing_table (id) VALUES (1);',
            ].join('\n'),
        }])).toThrow(/migration 1/);

        const table = db.prepare(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'should_rollback'",
        ).get();

        expect(table).toBeUndefined();
        expect(db.prepare(
            'SELECT version FROM schema_migrations WHERE version = 1',
        ).get()).toBeUndefined();
    });

    test('commits successful transaction operations', () => {
        db.exec('CREATE TABLE values_table (value TEXT NOT NULL);');

        withTransaction(db, () => {
            db.prepare('INSERT INTO values_table (value) VALUES (?)').run('Kaaju');
        });

        expect(db.prepare('SELECT value FROM values_table').get()).toEqual(
            expect.objectContaining({ value: 'Kaaju' }),
        );
    });

    test('rolls back transaction operations when an error is thrown', () => {
        db.exec('CREATE TABLE values_table (value TEXT NOT NULL);');

        expect(() => withTransaction(db, () => {
            db.prepare('INSERT INTO values_table (value) VALUES (?)').run('Kaaju');
            throw new Error('stop transaction');
        })).toThrow('stop transaction');

        expect(db.prepare('SELECT COUNT(*) AS count FROM values_table').get())
            .toEqual(expect.objectContaining({ count: 0 }));
    });
});
