const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

// Initialize sql.js synchronously (it returns a Promise). We'll load the wasm once.
let SQL = null;
(async () => {
  SQL = await initSqlJs({ locateFile: file => `node_modules/sql.js/dist/${file}` });
  // Export after init
  module.exports = { Database };
})();

class DatabaseWrapper {
  constructor(dbPath) {
    this.dbPath = dbPath;
    // Load existing DB file if exists, else create new empty DB.
    let fileBuffer = null;
    try {
      fileBuffer = fs.readFileSync(this.dbPath);
    } catch (_) {
      // File not found, start with empty buffer
      fileBuffer = new Uint8Array();
    }
    this.db = new SQL.Database(fileBuffer);
  }

  /**
   * Executes a SQL statement that doesn't return rows (e.g., CREATE, INSERT, UPDATE, DELETE).
   * Accepts optional parameters as an array.
   */
  exec(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.run(params);
    stmt.free();
  }

  /**
   * Prepares a statement and returns an object mimicking better-sqlite3's API with run/get/all.
   */
  prepare(sql) {
    const stmt = this.db.prepare(sql);
    return {
      run: (params = []) => {
        stmt.run(params);
        return stmt; // mimic return value
      },
      get: (params = []) => {
        const result = stmt.getAsObject(params);
        return result;
      },
      all: (params = []) => {
        const rows = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject(params));
        }
        stmt.reset();
        return rows;
      },
      free: () => stmt.free()
    };
  }

  /**
   * Saves the current database state back to the file.
   */
  save() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.dbPath, buffer);
  }

  pragma(setting) {
    // sql.js does not support pragma directly; ignore for now.
    return this;
  }
}

// Export a simple function similar to better-sqlite3's constructor
function Database(dbPath) {
  return new DatabaseWrapper(dbPath);
}
