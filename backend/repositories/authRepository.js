const pool = require("../config/database");

const findUserByEmail = async (email) => {
  const query = `
    SELECT
      u.id,
      u.nama,
      u.email,
      u.role,
      u.unit_kerja,
      CAST(uk.unit_kerja_id AS INTEGER) AS unit_kerja_id,
      u.foto,
      u.password,
      u.created_at,
      u.updated_at
    FROM users u
    LEFT JOIN unit_kerja uk ON LOWER(uk.nama) = LOWER(u.unit_kerja)
    WHERE u.deleted_at IS NULL
      AND LOWER(u.email) = LOWER($1)
    LIMIT 1
  `;

  const result = await pool.query(query, [email]);

  return result.rows[0] || null;
};

const findUserById = async (id) => {
  const query = `
    SELECT
      u.id,
      u.nama,
      u.email,
      u.role,
      u.unit_kerja,
      CAST(uk.unit_kerja_id AS INTEGER) AS unit_kerja_id,
      u.foto,
      u.created_at,
      u.updated_at
    FROM users u
    LEFT JOIN unit_kerja uk ON LOWER(uk.nama) = LOWER(u.unit_kerja)
    WHERE u.deleted_at IS NULL
      AND u.id = $1
    LIMIT 1
  `;

  const result = await pool.query(query, [id]);

  return result.rows[0] || null;
};

module.exports = {
  findUserByEmail,
  findUserById,
};