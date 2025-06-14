import { Global, Module } from '@nestjs/common';
import { PrismaService } from './services/database/prisma.service';
import { HasherService } from './services/crypto/hasher.service';
import { TimeService } from './utils/time.service';

@Global()
@Module({
  imports: [],
  providers: [PrismaService, HasherService, TimeService],
  exports: [PrismaService, HasherService, TimeService],
})
export class CommonModule {}
