import { createServer } from 'node:http';
import { enterpriseRequest } from './handler.mjs';

createServer(enterpriseRequest).listen(Number(process.env.MOCK_PORT || 4101), '127.0.0.1');
