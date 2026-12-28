import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { loadConfig } from '../config';
import { createDataSourceOptions } from './database';

export default new DataSource(createDataSourceOptions(loadConfig()));
