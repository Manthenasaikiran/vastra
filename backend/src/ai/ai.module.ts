import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { PrismaModule } from '../prisma/prisma.module';
import { VisionService } from './vision.service';

@Module({ imports: [PrismaModule], controllers: [AiController], providers: [AiService, VisionService] })
export class AiModule {}
