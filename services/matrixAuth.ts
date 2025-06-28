import {
  createClient,
  MatrixClient,
  LoginRequest,
  LoginResponse,
  RegisterResponse,
} from 'matrix-js-sdk';
import { ENV } from '@/config/environment';

export class MatrixAuthService {
  private static client: MatrixClient | null = null;

  private static getClient(): MatrixClient {
    if (!this.client) {
      this.client = createClient({ baseUrl: ENV.MATRIX_HOMESERVER });
    }
    return this.client;
  }

  static async login(
    username: string,
    password: string,
  ): Promise<LoginResponse> {
    const client = this.getClient();
    const res = await client.login('m.login.password', {
      user: username,
      password,
    } as LoginRequest);
    client.startClient();
    return res;
  }

  static async register(
    username: string,
    password: string,
  ): Promise<RegisterResponse> {
    const client = this.getClient();
    const res = await client.register(username, password, null, {
      type: 'm.login.dummy',
    });
    client.startClient();
    return res;
  }

  static async logout(): Promise<void> {
    if (!this.client) return;
    await this.client.logout(true);
    this.client = null;
  }
}
