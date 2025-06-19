declare module 'gun' {
  export interface GunInstance {
    get(key: string): GunInstance;
    put(data: any, callback?: (ack: any) => void): GunInstance;
    set(data: any): GunInstance;
    map(): GunInstance;
    once(callback?: (data: any, key?: string) => void): Promise<any>;
    on(callback: (data: any, key?: string) => void): { off: () => void };
    off(): void;
    back(amount?: number): GunInstance;
    SEA: {
      pair(): Promise<any>;
      encrypt(data: any, pair: any): Promise<string>;
      decrypt(data: string, pair: any): Promise<any>;
      sign(data: any, pair: any): Promise<string>;
      verify(data: any, pub: string): Promise<any>;
      work(data: any, salt: any, config?: any): Promise<string>;
    };
  }

  interface GunConstructor {
    (options?: any): GunInstance;
    new (options?: any): GunInstance;
  }

  const Gun: GunConstructor;
  export default Gun;
}
