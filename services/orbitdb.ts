import { create } from 'ipfs-core';
import OrbitDB from 'orbit-db';
import { createIdentity } from 'orbit-db-identity-provider';
import { AuthService } from './auth';
import { loggingService } from './logging';

class OrbitDBService {
  private ipfs: any | null = null;
  private orbitdb: any | null = null;
  private initPromise: Promise<void> | null = null;
  private caches: Record<string, any> = {};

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

  private async open<T extends 'feed' | 'doc' | 'keyvalue'>(
    type: T,
    name: string,
    options: any = {},
  ) {
    await this.initialize();
    if (!this.caches[name]) {
      const defaults = {
        accessController: { write: [this.orbitdb.identity.id] },
      };
      this.caches[name] = await (this.orbitdb as any)[type](
        name,
        Object.assign({}, defaults, options),
      );
      await this.caches[name].load();
    }
    return this.caches[name];
  }

  async openFeed(name: string, options?: any) {
    return this.open('feed', name, options);
  }

  async openDoc(name: string, options?: any) {
    return this.open('doc', name, options);
  }

  async openKeyValue(name: string, options?: any) {
    return this.open('keyvalue', name, options);
  }

  async getPublicKey(id: string): Promise<Uint8Array | null> {
    await this.initialize();
    try {
      const key = await this.orbitdb.identity.provider.keystore.getKey(id);
      return key?.publicKey || null;
    } catch {
      return null;
    }
  }
}

export const orbitdbService = new OrbitDBService();
