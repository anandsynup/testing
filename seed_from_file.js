require('dotenv').config();

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const { createPool, mapPlaceToRow, upsertBusiness } = require('./sync_businesses');

async function loadSamplePlaces() {
  const filePath = path.join(__dirname, 'sample_places.json');
  const raw = await fs.promises.readFile(filePath, 'utf8');
  const json = JSON.parse(raw);

  if (!json || !Array.isArray(json.data)) {
    throw new Error('The "data" array was not found in sample_places.json');
  }

  return json.data;
}

async function seedFromFile() {
  const pool = await createPool();
  const conn = await pool.getConnection();

  try {
    const places = await loadSamplePlaces();
    console.log(`Loaded ${places.length} places from sample_places.json`);

    await conn.beginTransaction();

    for (const place of places) {
      const row = mapPlaceToRow(place);
      if (!row.display_name) continue;
      await upsertBusiness(conn, row);
    }

    await conn.commit();
    console.log('Sample data has been successfully inserted.');
  } catch (err) {
    console.error('Seeding failed:', err.message || err);
    try {
      await conn.rollback();
    } catch (_) {}
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedFromFile().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
