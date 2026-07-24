import { Injectable } from '@nestjs/common';
import { hash, verify } from 'argon2';

@Injectable()
export class HasherService {
  async hash(password: string): Promise<string> {
    return await hash(password);
  }

  async verify(password: string, hash: string): Promise<boolean> {
    return await verify(hash, password);
  }
}
