/**
 * index.ts
 * Basic Express + TypeScript Starter
 * -----------------------------------
 * This file boots up an Express server with common middleware and an example route.
 */

import express, { Application, Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';

// Load environment variables from .env
dotenv.config();

const app: Application = express();

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(helmet()); // Security headers
app.use(morgan('dev')); // HTTP request logger
app.use(compression()); // Gzip compression
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Example route
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({ message: 'Welcome to Express + TypeScript Starter' });
});

// Example error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
