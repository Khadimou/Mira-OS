import pg from 'pg';

const { Pool } = pg;

let pool;
function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 1,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000,
    });
  }
  return pool;
}

// SQS consumer with partial batch failure reporting.
// Expected message body (JSON): { trackerId, latitude, longitude, speed?, heading?,
//   odometer?, ignition?, battery?, recordedAt? }
export const handler = async (event) => {
  const db = getPool();
  const batchItemFailures = [];

  for (const record of event.Records ?? []) {
    try {
      const p = JSON.parse(record.body);
      if (!p.trackerId || p.latitude == null || p.longitude == null) {
        throw new Error('invalid payload: trackerId, latitude, longitude required');
      }
      const recordedAt = p.recordedAt ? new Date(p.recordedAt) : new Date();
      if (Number.isNaN(recordedAt.getTime())) throw new Error('invalid recordedAt');

      const client = await db.connect();
      try {
        await client.query('BEGIN');
        await client.query(
          `INSERT INTO positions
             (id, tracker_id, latitude, longitude, speed, heading, odometer, ignition, battery, recorded_at, received_at)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, now())`,
          [
            p.trackerId,
            p.latitude,
            p.longitude,
            p.speed ?? null,
            p.heading ?? null,
            p.odometer ?? null,
            p.ignition ?? null,
            p.battery ?? null,
            recordedAt,
          ],
        );
        await client.query(
          `UPDATE vehicle_trackers
             SET last_seen_at = $2, last_lat = $3, last_lng = $4, status = 'ACTIVE', updated_at = now()
           WHERE id = $1`,
          [p.trackerId, recordedAt, p.latitude, p.longitude],
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('record failed', record.messageId, err.message);
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures };
};
