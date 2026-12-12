import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FireScenario } from "./entities/fire-scenario.entity";
import { FireService } from "./fire.service";
import { FireController } from "./fire.controller";
import { AccountsModule } from "../accounts/accounts.module";

@Module({
  imports: [TypeOrmModule.forFeature([FireScenario]), AccountsModule],
  providers: [FireService],
  controllers: [FireController],
})
export class FireModule {}
