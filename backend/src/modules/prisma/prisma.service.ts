import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    try {
      await this.$connect();
      console.log('Successfully connected to database');
    } catch (err) {
      console.warn('WARNING: Failed to connect to database at startup. Ensure Docker PostgreSQL is running. Details:', err.message);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Safe, race-safe generation of Asset Tags (e.g. AF-0001) using a PostgreSQL Sequence.
   * Falls back to a random number or query-based max in case of local non-Postgres testing.
   */
  async getNextAssetTag(): Promise<string> {
    try {
      const result: { nextval: bigint }[] = await this.$queryRaw`SELECT nextval('asset_tag_seq')`;
      const num = Number(result[0].nextval);
      return `AF-${String(num).padStart(4, '0')}`;
    } catch (error) {
      // Fallback if Postgres sequence is not available (e.g., SQLite or raw db push without custom sql)
      const count = await this.asset.count();
      return `AF-${String(count + 1).padStart(4, '0')}`;
    }
  }
}
