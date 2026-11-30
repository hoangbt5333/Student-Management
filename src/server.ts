import 'dotenv/config';
import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import express, { type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

const ALLOWED_COLLECTIONS = new Set([
  'students',
  'classes',
  'teachers',
  'subjects',
  'grades',
  'courses',
  'users',
]);

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaReadyPromise: Promise<void> | null = null;

function getSql(): NeonQueryFunction<false, false> {
  if (cachedSql) {
    return cachedSql;
  }
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  cachedSql = neon(databaseUrl);
  return cachedSql;
}

async function ensureSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = sql`
      CREATE TABLE IF NOT EXISTS records (
        collection TEXT NOT NULL,
        id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (collection, id)
      )
    `
      .then(() => undefined)
      .catch((error) => {
        schemaReadyPromise = null;
        throw error;
      });
  }
  await schemaReadyPromise;
}

function getCollectionParam(req: Request, res: Response): string | null {
  const resource = String(req.params['resource'] ?? '');
  if (!ALLOWED_COLLECTIONS.has(resource)) {
    res.status(404).json({ error: `Unknown collection: ${resource}` });
    return null;
  }
  return resource;
}

function handleApiError(res: Response, error: unknown): void {
  const message = error instanceof Error ? error.message : 'Internal server error';
  console.error('[API Error]', error);
  res.status(500).json({ error: message });
}

const apiRouter = express.Router();
apiRouter.use(express.json());

apiRouter.get('/:resource', async (req, res) => {
  const collection = getCollectionParam(req, res);
  if (!collection) return;

  try {
    const sql = getSql();
    await ensureSchema(sql);
    const rows = await sql`
      SELECT data
      FROM records
      WHERE collection = ${collection}
      ORDER BY created_at ASC, id ASC
    `;
    res.json(rows.map((row) => row['data']));
  } catch (error) {
    handleApiError(res, error);
  }
});

apiRouter.get('/:resource/:id', async (req, res) => {
  const collection = getCollectionParam(req, res);
  if (!collection) return;

  try {
    const sql = getSql();
    await ensureSchema(sql);
    const id = String(req.params['id']);
    const rows = await sql`
      SELECT data
      FROM records
      WHERE collection = ${collection} AND id = ${id}
    `;
    if (rows.length === 0) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }
    res.json(rows[0]['data']);
  } catch (error) {
    handleApiError(res, error);
  }
});

apiRouter.post('/:resource', async (req, res) => {
  const collection = getCollectionParam(req, res);
  if (!collection) return;

  try {
    const sql = getSql();
    await ensureSchema(sql);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const id = body['id'] ? String(body['id']) : randomUUID().slice(0, 8);
    const payload = { ...body, id };

    const rows = await sql`
      INSERT INTO records (collection, id, data)
      VALUES (${collection}, ${id}, ${JSON.stringify(payload)}::jsonb)
      ON CONFLICT (collection, id)
      DO UPDATE SET data = EXCLUDED.data
      RETURNING data
    `;
    res.status(201).json(rows[0]['data']);
  } catch (error) {
    handleApiError(res, error);
  }
});

apiRouter.put('/:resource/:id', async (req, res) => {
  const collection = getCollectionParam(req, res);
  if (!collection) return;

  try {
    const sql = getSql();
    await ensureSchema(sql);
    const id = String(req.params['id']);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const payload = { ...body, id };

    const rows = await sql`
      INSERT INTO records (collection, id, data)
      VALUES (${collection}, ${id}, ${JSON.stringify(payload)}::jsonb)
      ON CONFLICT (collection, id)
      DO UPDATE SET data = EXCLUDED.data
      RETURNING data
    `;
    res.json(rows[0]['data']);
  } catch (error) {
    handleApiError(res, error);
  }
});

apiRouter.patch('/:resource/:id', async (req, res) => {
  const collection = getCollectionParam(req, res);
  if (!collection) return;

  try {
    const sql = getSql();
    await ensureSchema(sql);
    const id = String(req.params['id']);
    const existingRows = await sql`
      SELECT data
      FROM records
      WHERE collection = ${collection} AND id = ${id}
    `;
    if (existingRows.length === 0) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    const existing = existingRows[0]['data'] as Record<string, unknown>;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const payload = { ...existing, ...body, id };

    const rows = await sql`
      UPDATE records
      SET data = ${JSON.stringify(payload)}::jsonb
      WHERE collection = ${collection} AND id = ${id}
      RETURNING data
    `;
    res.json(rows[0]['data']);
  } catch (error) {
    handleApiError(res, error);
  }
});

apiRouter.delete('/:resource/:id', async (req, res) => {
  const collection = getCollectionParam(req, res);
  if (!collection) return;

  try {
    const sql = getSql();
    await ensureSchema(sql);
    const id = String(req.params['id']);
    const rows = await sql`
      DELETE FROM records
      WHERE collection = ${collection} AND id = ${id}
      RETURNING id
    `;
    if (rows.length === 0) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }
    res.json({});
  } catch (error) {
    handleApiError(res, error);
  }
});

app.use('/api', apiRouter);

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
