import { Global, Module } from '@nestjs/common';
import { AppConfig } from './app-config';
import { parseEnv } from './env.schema';
import { loadRootEnv } from './load-env';

@Global()
@Module({
  providers: [
    {
      provide: AppConfig,
      useFactory: (): AppConfig => {
        loadRootEnv();
        return new AppConfig(parseEnv());
      },
    },
  ],
  exports: [AppConfig],
})
export class ConfigModule {}
