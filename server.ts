import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  clearRuntimeOverride,
  getPublicConnectionMeta,
  testMySQLConnection,
  updateRuntimeConnection,
} from './server/db/mysqlClient.ts';
import {
  assignRoleToUser,
  createRole,
  createUser,
  deleteRole,
  deleteUser,
  executeSqlCommand,
  getServerOverview,
  grantPrivileges,
  listActivities,
  listPrivileges,
  listRoles,
  listSqlHistory,
  listUsers,
  listVariables,
  resetApplicationData,
  revokePrivilege,
  revokeRoleFromUser,
  updateResourceLimits,
  updateUser,
  updateVariable,
} from './server/services/adminService.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  const handleError = (res: Response, err: unknown, statusCode = 400) => {
    const message = err instanceof Error ? err.message : 'Серверлік қате орын алды.';
    res.status(statusCode).json({ error: message });
  };

  // Overview & Connection
  app.get('/api/overview', async (_req: Request, res: Response) => {
    try {
      const data = await getServerOverview();
      res.json(data);
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  app.get('/api/connection/status', async (_req: Request, res: Response) => {
    try {
      const status = await testMySQLConnection();
      res.json({ ...status, meta: getPublicConnectionMeta() });
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  app.post('/api/connection/test', async (req: Request, res: Response) => {
    try {
      const { host, port, user, password, database } = req.body ?? {};
      const status = await updateRuntimeConnection({
        host: typeof host === 'string' && host.trim() ? host.trim() : undefined,
        port: port !== undefined && port !== '' ? Number(port) : undefined,
        user: typeof user === 'string' && user.trim() ? user.trim() : undefined,
        password: typeof password === 'string' ? password : undefined,
        database: typeof database === 'string' ? database.trim() : undefined,
      });
      res.json(status);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.post('/api/connection/reset', async (_req: Request, res: Response) => {
    try {
      const status = await clearRuntimeOverride();
      res.json(status);
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  // Users
  app.get('/api/users', async (_req: Request, res: Response) => {
    try {
      res.json(await listUsers());
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  app.post('/api/users', async (req: Request, res: Response) => {
    try {
      const result = await createUser(req.body);
      res.status(201).json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.patch('/api/users/:id', async (req: Request, res: Response) => {
    try {
      const result = await updateUser(String(req.params.id), req.body);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.delete('/api/users/:id', async (req: Request, res: Response) => {
    try {
      const result = await deleteUser(String(req.params.id));
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  // Resource Limits
  app.put('/api/users/:id/limits', async (req: Request, res: Response) => {
    try {
      const result = await updateResourceLimits(String(req.params.id), req.body);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  // Privileges
  app.get('/api/privileges', async (_req: Request, res: Response) => {
    try {
      res.json(await listPrivileges());
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  app.post('/api/privileges/grant', async (req: Request, res: Response) => {
    try {
      const result = await grantPrivileges(req.body);
      res.status(201).json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.post('/api/privileges/:id/revoke', async (req: Request, res: Response) => {
    try {
      const result = await revokePrivilege(String(req.params.id), req.body?.privileges);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  // Roles
  app.get('/api/roles', async (_req: Request, res: Response) => {
    try {
      res.json(await listRoles());
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  app.post('/api/roles', async (req: Request, res: Response) => {
    try {
      const result = await createRole(req.body);
      res.status(201).json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.delete('/api/roles/:id', async (req: Request, res: Response) => {
    try {
      const result = await deleteRole(String(req.params.id));
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.post('/api/roles/assign', async (req: Request, res: Response) => {
    try {
      const result = await assignRoleToUser(req.body);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.post('/api/roles/revoke', async (req: Request, res: Response) => {
    try {
      const result = await revokeRoleFromUser(req.body);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  // System Variables
  app.get('/api/variables', async (_req: Request, res: Response) => {
    try {
      res.json(await listVariables());
    } catch (err) {
      handleError(res, err, 500);
    }
  });

  app.patch('/api/variables', async (req: Request, res: Response) => {
    try {
      const result = await updateVariable(req.body);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  // SQL Command Center
  app.post('/api/sql/execute', async (req: Request, res: Response) => {
    try {
      const query = String(req.body?.query || '');
      const result = await executeSqlCommand(query);
      res.json(result);
    } catch (err) {
      handleError(res, err, 400);
    }
  });

  app.get('/api/sql/history', (_req: Request, res: Response) => {
    res.json({ history: listSqlHistory() });
  });

  // Activity Log & Reset
  app.get('/api/activities', (_req: Request, res: Response) => {
    res.json({ activities: listActivities() });
  });

  app.post('/api/local/reset', (_req: Request, res: Response) => {
    resetApplicationData();
    res.json({ ok: true });
  });

  // Vite Dev Middleware or Static Production Dist
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MySQL AdminPro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
