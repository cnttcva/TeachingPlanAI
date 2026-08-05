import {
  createDatabaseClient,
  type Database,
  type DatabaseClient,
} from '@teaching-plan-ai/database';
import { parseApiEnvironment } from '@teaching-plan-ai/configuration';
import { Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';

@Injectable()
export class DatabaseService implements OnModuleInit, OnApplicationShutdown {
  private readonly client: DatabaseClient;

  constructor() {
    const environment = parseApiEnvironment(process.env);

    this.client = createDatabaseClient({
      connectionString: environment.DATABASE_URL,
    });
  }

  get database(): Database {
    return this.client.database;
  }

  async onModuleInit(): Promise<void> {
    await this.client.pool.query('select 1');
  }

  async onApplicationShutdown(): Promise<void> {
    await this.client.close();
  }
}
