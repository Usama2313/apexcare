const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

function Database(dbPath) {
  // Ensure directory exists
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new sqlite3.Database(dbPath);

  return {
    // Execute a statement that doesn't return rows (CREATE, INSERT, UPDATE, DELETE)
    exec(sql) {
      return new Promise((resolve, reject) => {
        db.exec(sql, err => {
          if (err) reject(err);
          else resolve();
        });
      });
    },
    // Prepare a statement and return an object with run/get/all methods similar to better-sqlite3
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        run(params = []) {
          return new Promise((resolve, reject) => {
            stmt.run(params, function (err) {
              if (err) reject(err);
              else resolve(this);
            });
          });
        },
        get(params = []) {
          return new Promise((resolve, reject) => {
            stmt.get(params, (err, row) => {
              if (err) reject(err);
              else resolve(row);
            });
          });
        },
        all(params = []) {
          return new Promise((resolve, reject) => {
            stmt.all(params, (err, rows) => {
              if (err) reject(err);
              else resolve(rows);
            });
          });
        },
        finalize() {
          stmt.finalize();
        }
      };
    },
    // For compatibility with code that calls pragma (no‑op here)
    pragma() { return this; },
    close() {
      db.close();
    }
  };
}

module.exports = { Database };
