import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/appConfig.module';
import { FeaturesModule } from '../features/features.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [AppConfigModule, FeaturesModule, CommonModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
