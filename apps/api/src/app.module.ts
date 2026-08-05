import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CurrentContextModule } from './current-context/current-context.module';

@Module({
  imports: [CurrentContextModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
