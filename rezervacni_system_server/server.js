// server.js - Simple Express server with SQLite (better-sqlite3)
const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const Database = require('better-sqlite3');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// DB
const dbFile = path.join(__dirname, 'data', 'bookings.db');
const fs = require('fs');
if (!fs.existsSync(path.join(__dirname, 'data'))) fs.mkdirSync(path.join(__dirname, 'data'));
const db = new Database(dbFile);

db.prepare(`CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  location TEXT NOT NULL,
  start TEXT NOT NULL,
  end TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  notes TEXT,
  created TEXT NOT NULL,
  UNIQUE(date, location, start)
)`).run();

// Constants
const DATES = ['2025-11-11','2025-12-03','2026-01-08'];
const LOCATIONS = { 'Mezibori': 90, 'Most': 60 };
const START_MIN = 8 * 60; // 8:00
const END_MIN = 14 * 60;  // 14:00

function pad(n){return String(n).padStart(2,'0');}
function minutesToTime(mins){const h=Math.floor(mins/60);const m=mins%60;return pad(h)+':'+pad(m);}

// Serve static frontend
app.use('/', express.static(path.join(__dirname, 'public')));

// API: get available slots for date+location
app.get('/api/slots', (req,res)=>{
  const date = req.query.date;
  const location = req.query.location;
  const step = parseInt(req.query.step) || 15;
  if(!date || !location) return res.status(400).json({error:'date and location required'});
  if(!DATES.includes(date)) return res.status(400).json({error:'invalid date'});
  if(!LOCATIONS[location]) return res.status(400).json({error:'invalid location'});
  const dur = LOCATIONS[location];
  const slots = [];
  for(let t=START_MIN; t+dur<=END_MIN; t+=step){
    slots.push({start: minutesToTime(t), end: minutesToTime(t+dur)});
  }
  // get existing bookings for date+location
  const rows = db.prepare('SELECT start FROM bookings WHERE date = ? AND location = ?').all(date, location);
  const taken = new Set(rows.map(r=>r.start));
  const result = slots.map(s=>({...s, taken: taken.has(s.start)}));
  res.json({date,location,slots: result});
});

// API: list bookings (all)
app.get('/api/bookings', (req,res)=>{
  const rows = db.prepare('SELECT * FROM bookings ORDER BY date, start').all();
  res.json(rows);
});

// API: create booking
app.post('/api/bookings', (req,res)=>{
  const {date, location, start, end, name, email, notes} = req.body;
  if(!date || !location || !start || !end || !name) return res.status(400).json({error:'missing fields'});
  if(!DATES.includes(date)) return res.status(400).json({error:'invalid date'});
  if(!LOCATIONS[location]) return res.status(400).json({error:'invalid location'});
  // enforce uniqueness due to UNIQUE constraint
  try{
    const info = db.prepare('INSERT INTO bookings (date, location, start, end, name, email, notes, created) VALUES (?,?,?,?,?,?,?,?)')
      .run(date, location, start, end, name, email||'', notes||'', new Date().toISOString());
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json(booking);
  } catch(e){
    if(e && e.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({error:'slot_taken'});
    console.error(e);
    return res.status(500).json({error:'server_error'});
  }
});

// API: cancel booking by id
app.delete('/api/bookings/:id', (req,res)=>{
  const id = parseInt(req.params.id);
  if(!id) return res.status(400).json({error:'invalid id'});
  const info = db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
  if(info.changes===0) return res.status(404).json({error:'not_found'});
  res.json({success:true});
});

// fallback
app.use((req,res)=>res.status(404).send('Not found'));

const port = process.env.PORT || 3000;
app.listen(port, ()=>console.log('Server listening on http://localhost:'+port));
