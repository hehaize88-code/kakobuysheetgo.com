import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { File } from "node:buffer";
import { DatabaseSync } from "node:sqlite";
import worker from "./dist/server/index.js";

class D1Statement {
  constructor(database, sql) {
    this.database = database;
    this.sql = sql;
    this.bindings = [];
  }

  bind(...values) {
    const statement = new D1Statement(this.database, this.sql);
    statement.bindings = values;
    return statement;
  }

  async all() {
    const results = this.database.prepare(this.sql).all(...this.bindings);
    return { success: true, results };
  }

  async first() {
    return this.database.prepare(this.sql).get(...this.bindings) || null;
  }

  async run() {
    const result = this.database.prepare(this.sql).run(...this.bindings);
    return { success: true, meta: { changes: result.changes, last_row_id: Number(result.lastInsertRowid) } };
  }
}

class D1Mock {
  constructor(database) {
    this.database = database;
  }

  prepare(sql) {
    return new D1Statement(this.database, sql);
  }

  async batch(statements) {
    return Promise.all(statements.map((statement) => statement.run()));
  }
}
export { D1Mock }
