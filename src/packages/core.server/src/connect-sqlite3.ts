import events from 'node:events';

const ONE_DAY = 86400000;

interface SQLiteStoreOptions {
    table?: string;
    db?: any;
    concurrentDb?: boolean;
    [key: string]: any;
}

interface SessionData {
    cookie: {
        maxAge?: number | null;
        expires?: string | Date;
        [key: string]: any;
    };
    [key: string]: any;
}

type SessionCallback = (err?: any, result?: any) => void;

function connectSQLite(connect: any): any {
    const Store: any = (connect.session) ? connect.session.Store : connect.Store;

    function dbCleanup(store: SQLiteStore): void {
        const now = new Date().getTime();
        try {
            store.db.prepare('DELETE FROM ' + store.table + ' WHERE ? > expired').run(now);
        } catch (err) {
            console.error('Database cleanup error:', err);
        }
    }

    class SQLiteStore extends Store {
        table: string;
        db: any;
        client: events.EventEmitter;

        constructor(options: SQLiteStoreOptions = {}) {
            super(options);

            this.table = options.table || 'sessions';
            this.db = options.db;
            this.client = new events.EventEmitter();

            try {
                if (options.concurrentDb) {
                    this.db.pragma('journal_mode = WAL');
                }

                this.db.exec('CREATE TABLE IF NOT EXISTS ' + this.table + ' (' +
                    'sid PRIMARY KEY, ' +
                    'expired INTEGER, ' +
                    'sess TEXT)'
                );

                this.client.emit('connect');
                dbCleanup(this);
                setInterval(dbCleanup, ONE_DAY, this).unref();
            } catch (err) {
                throw err;
            }
        }

        get(sid: string, fn: SessionCallback): void {
            const now = new Date().getTime();
            try {
                const stmt = this.db.prepare('SELECT sess FROM ' + this.table + ' WHERE sid = ? AND ? <= expired');
                const row = stmt.get(sid, now);

                if (!row) return fn();
                fn(null, JSON.parse(row.sess));
            } catch (err) {
                fn(err);
            }
        }

        set(sid: string, sess: SessionData, fn?: SessionCallback): void {
            try {
                const maxAge = sess.cookie.maxAge;
                const now = new Date().getTime();
                const expired = maxAge ? now + maxAge : now + ONE_DAY;
                const sessStr = JSON.stringify(sess);

                const stmt = this.db.prepare('INSERT OR REPLACE INTO ' + this.table + ' VALUES (?, ?, ?)');
                stmt.run(sid, expired, sessStr);

                if (fn) fn();
            } catch (e) {
                if (fn) fn(e);
            }
        }

        destroy(sid: string, fn?: SessionCallback): void {
            try {
                const stmt = this.db.prepare('DELETE FROM ' + this.table + ' WHERE sid = ?');
                stmt.run(sid);
                if (fn) fn();
            } catch (err) {
                if (fn) fn(err);
            }
        }

        all(fn: SessionCallback): void {
            try {
                const stmt = this.db.prepare('SELECT * FROM ' + this.table);
                const rows = stmt.all();
                const sessions = rows.map((row: any) => JSON.parse(row.sess));
                fn(null, sessions);
            } catch (err) {
                fn(err);
            }
        }

        length(fn: SessionCallback): void {
            try {
                const stmt = this.db.prepare('SELECT COUNT(*) AS count FROM ' + this.table);
                const row = stmt.get();
                fn(null, row.count);
            } catch (err) {
                fn(err);
            }
        }

        clear(fn?: SessionCallback): void {
            try {
                this.db.exec('DELETE FROM ' + this.table);
                if (fn) fn(null, true);
            } catch (err) {
                if (fn) fn(err);
            }
        }

        touch(sid: string, session: SessionData, fn?: SessionCallback): void {
            if (session && session.cookie && session.cookie.expires) {
                try {
                    const now = new Date().getTime();
                    const cookieExpires = new Date(session.cookie.expires).getTime();

                    const stmt = this.db.prepare('UPDATE ' + this.table + ' SET expired = ? WHERE sid = ? AND ? <= expired');
                    stmt.run(cookieExpires, sid, now);

                    if (fn) fn(null, true);
                } catch (err) {
                    if (fn) fn(err);
                }
            } else {
                if (fn) fn(null, true);
            }
        }
    }

    return SQLiteStore;
}

export { connectSQLite };