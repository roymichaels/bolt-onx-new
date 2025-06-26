import { create } from 'ipfs-core';
import OrbitDB from 'orbit-db';
import { createIdentity } from 'orbit-db-identity-provider';
import { AuthService } from './auth';
import { loggingService } from './logging';

class OrbitDBService {
  private ipfs: any | null = null;
  private orbitdb: any | null = null;
  private initPromise: Promise<void> | null = null;

  async initialize(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this._initialize();
    return this.initPromise;
  }

  private async _initialize(): Promise<void> {
    loggingService.info('OrbitDB: initializing...');
    this.ipfs = await create({
      repo: './ipfs',
      ipns: { pubsub: true },
    });
    const user = await AuthService.getCurrentUser();
    const identity = await createIdentity({ id: user?.username || 'anonymous' });
    this.orbitdb = await OrbitDB.createInstance(this.ipfs, { identity });
    loggingService.info('OrbitDB: initialized');
  }

  async openFeed(name: string, options?: any) {
    await this.initialize();
    return this.orbitdb.feed(name, options);
  }
}

export const orbitdbService = new OrbitDBService();
