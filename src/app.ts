import 'reflect-metadata';
import express from 'express';
import { Express } from 'express';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { httpLogger } from './config/logger.js';
import { openApiSpec } from './docs/openapi.js';
import veiculoRoute from './veiculo/routes/veiculo.route.js';
import locacaoRoute from './locacao/routes/locacao.route.js';
import authRoute from './auth/routes/auth.route.js';
import healthRoute from './health/routes/health.route.js';
import { errorHandler } from './middleware/error-handler.middleware.js';

export const app: Express = express();
app.use(httpLogger);
app.use(express.json());
app.use(cookieParser());

app.get('/docs.json', (_req, res) => res.json(openApiSpec));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use('/health-check', healthRoute);
app.use('/auth', authRoute);
app.use('/veiculo', veiculoRoute);
app.use('/locacao', locacaoRoute);

app.use(errorHandler);