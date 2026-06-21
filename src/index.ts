import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { billOrdersRouter } from './routes/billOrders.js';
import { healthRouter } from './routes/health.js';

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
  }),
);
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/bill-orders', billOrdersRouter);

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  },
);

app.listen(config.port, () => {
  console.log(`Bill pay demo BFF listening on http://localhost:${config.port}`);
});
