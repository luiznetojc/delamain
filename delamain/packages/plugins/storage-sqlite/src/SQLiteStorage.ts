import { Storage } from '@prompt-mestre/core';
import sqlite3 from 'sqlite3';
import { promisify } from 'util';

export class SQLiteStorage implements Storage {
  private db: sqlite3.Database;
  private runAsync: (sql: string, params: any) => Promise<any>;
  private getAsync: (sql: string, params: any) => Promise<any>;
  private allAsync: (sql: string, params: any) => Promise<any[]>;

  constructor(filename: string = ':memory:') {
    this.db = new sqlite3.Database(filename);
    this.runAsync = promisify(this.db.run.bind(this.db));
    this.getAsync = promisify(this.db.get.bind(this.db));
    this.allAsync = promisify(this.db.all.bind(this.db));
  }

  async init(): Promise<void> {
    await this.runAsync(
      `CREATE TABLE IF NOT EXISTS kv_store (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
      []
    );
  }

  async save(key: string, data: any): Promise<void> {
    const value = JSON.stringify(data);
    await this.runAsync(
      `INSERT INTO kv_store (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    );
  }

  async load<T>(key: string): Promise<T | null> {
    const row = await this.getAsync(`SELECT value FROM kv_store WHERE key = ?`, [key]);
    if (row && row.value) {
      return JSON.parse(row.value) as T;
    }
    return null;
  }

  async delete(key: string): Promise<void> {
    await this.runAsync(`DELETE FROM kv_store WHERE key = ?`, [key]);
  }

  async list(prefix: string = ''): Promise<string[]> {
    const rows = await this.allAsync(
      `SELECT key FROM kv_store WHERE key LIKE ?`,
      [`${prefix}%`]
    );
    return rows.map(r => r.key);
  }

  async close(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}
