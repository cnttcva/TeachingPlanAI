import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthenticationModule } from './authentication/authentication.module';
import { CurrentContextModule } from './current-context/current-context.module';

@Module({
  imports: [AuthenticationModule, CurrentContextModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
