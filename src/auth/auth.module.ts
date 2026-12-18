import {Global, Module} from '@nestjs/common';
import {AuthController} from './auth.controller';
import {SesionService} from './sesion.service';

@Global()
@Module({controllers: [AuthController], providers: [SesionService], exports: [SesionService]})
export class AuthModule {}
