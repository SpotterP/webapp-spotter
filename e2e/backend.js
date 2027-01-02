// Arranca el backend de verdad para los tests, con un MongoDB en memoria que se borra al terminar.
import { createRequire } from 'node:module';
import path from 'node:path';

const backend = path.resolve(process.env.BACKEND_DIR ?? '../backend-spotter');

const require = createRequire(path.join(backend, 'package.json'));
const { MongoMemoryServer } = require('mongodb-memory-server');

const mongo = await MongoMemoryServer.create();

Object.assign(process.env, {
  NODE_ENV: 'test',
  SERVER_PORT: '1338',
  MONGO_URL: `${mongo.getUri()}spotter_e2e`,
  CORS_ORIGIN: 'http://localhost:5174',
  AUTH_RATE_LIMIT_MAX: '1000',
  JWT_SECRET: 'hola',
  JWT_REFRESH_SECRET: 'hols',
  S3_ENDPOINT: 'http://127.0.0.1:1',
  S3_PUBLIC_URL: 'http://127.0.0.1:1',
  S3_KEY: 'e2e-key',
  S3_SECRET: 'e2e-secret',
});

process.chdir(backend);
require('tsx/cjs');
require('./src/server.ts');
