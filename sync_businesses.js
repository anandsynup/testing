require('dotenv').config();

const mysql = require('mysql2/promise');

function createPool() {
  return mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: parseInt(process.env.MYSQL_PORT || '3306', 10),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DB || 'lead_service_production',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

function mapPlaceToRow(place) {
  if (!place) return null;

  const emails = [place.email_1, place.email_2, place.email_3].filter(Boolean);
  const social_links = {};
  if (place.facebook) social_links.facebook = place.facebook;
  if (place.twitter) social_links.twitter = place.twitter;
  if (place.instagram) social_links.instagram = place.instagram;

  return {
    display_name: place.display_name,
    type: place.type || null,
    category: place.type || null,
    phone_number: place.phone || null,
    website: place.site || null,
    country_code: place.country_code || null,
    state: place.state || null,
    city: place.city || null,
    county: place.county || null,
    street: place.street || null,
    postal_code: place.postal_code || null,
    address: place.address || null,
    latitude: place.latitude ?? null,
    longitude: place.longitude ?? null,
    rating: place.rating ?? null,
    rating_count: place.reviews ?? 0,
    photos_count: place.photos_count ?? 0,
    range: place.range || null,
    business_status: place.business_status || null,
    verified: place.verified ? 1 : 0,
    google_place_id: place.gmb_id || null,
    knowledge_graph_id: place.os_id || null,
    working_hours: Object.keys(place.working_hours || {}).length
      ? JSON.stringify(place.working_hours)
      : null,
    emails: emails.length ? JSON.stringify(emails) : null,
    social_links: Object.keys(social_links).length ? JSON.stringify(social_links) : null,
    media: place.photo ? JSON.stringify([{ url: place.photo }]) : null,
    created_at: new Date(),
    updated_at: new Date(),
  };
}

function quoteCol(col) {
  return col === 'range' ? '`range`' : col;
}

async function upsertBusiness(conn, row) {
  const table = 'businesses';
  const columns = Object.keys(row).filter((k) => row[k] != null);
  const values = columns.map((c) => row[c]);
  const placeholders = columns.map(() => '?').join(', ');
  const quotedCols = columns.map(quoteCol).join(', ');
  const updates = columns
    .filter((c) => c !== 'google_place_id' && c !== 'knowledge_graph_id')
    .map((c) => `${quoteCol(c)} = VALUES(${quoteCol(c)})`)
    .join(', ');

  const sql = `
    INSERT INTO ${table} (${quotedCols})
    VALUES (${placeholders})
    ON DUPLICATE KEY UPDATE ${updates || 'updated_at = NOW()'}
  `;

  await conn.execute(sql, values);
}

module.exports = {
  createPool,
  mapPlaceToRow,
  upsertBusiness,
};

if (require.main === module) {
  console.log('Use "npm run seed" to seed from sample_places.json');
  process.exit(0);
}
