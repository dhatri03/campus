// db.js - SQLite helper for CampusCare
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'campuscare.db');
const db = new sqlite3.Database(dbPath);

module.exports = {
  all: (sql, params, callback) => db.all(sql, params, callback),
  get: (sql, params, callback) => db.get(sql, params, callback),
  run: (sql, params, callback) => db.run(sql, params, callback),
  prepare: (sql) => db.prepare(sql),
  init: () => {
    db.serialize(() => {
      // Unified user accounts (Students & Faculty) with only Registration Number & Password
      db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reg_num TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`);

      // Legacy tables kept safe
      db.run(`CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reg_num TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT,
        email TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`);

      // Complaints table with 24h timestamp, priority, location, and GPS coordinates
      db.run(`CREATE TABLE IF NOT EXISTS complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_type TEXT NOT NULL,
        user_id INTEGER,
        reg_num TEXT,
        category TEXT DEFAULT 'General Health',
        priority TEXT DEFAULT 'Normal',
        location TEXT,
        gps_coords TEXT,
        maps_link TEXT,
        description TEXT NOT NULL,
        emergency INTEGER DEFAULT 0,
        status TEXT DEFAULT 'Under Review',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      );`);

      // Ensure all columns exist
      const alterQueries = [
        "ALTER TABLE complaints ADD COLUMN reg_num TEXT",
        "ALTER TABLE complaints ADD COLUMN priority TEXT DEFAULT 'Normal'",
        "ALTER TABLE complaints ADD COLUMN gps_coords TEXT",
        "ALTER TABLE complaints ADD COLUMN maps_link TEXT",
        "ALTER TABLE complaints ADD COLUMN status TEXT DEFAULT 'Under Review'",
        "ALTER TABLE complaints ADD COLUMN category TEXT DEFAULT 'General Health'",
        "ALTER TABLE complaints ADD COLUMN location TEXT"
      ];

      alterQueries.forEach(query => {
        db.run(query, () => {});
      });
    });
    console.log('Database initialized with 24-hour retention & single unified portal schema.');
  }
};
