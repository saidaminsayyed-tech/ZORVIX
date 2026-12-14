import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SkillBattle, SkillBattleSchema } from './schemas/skill-battle.schema';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { SkillBattleService } from './skill-battle.service';
import { SkillBattleController } from './skill-battle.controller';
import { StudentsModule } from '../students/students.module';

@Module({
  imports: [
    StudentsModule,
    MongooseModule.forFeature([
      { name: SkillBattle.name, schema: SkillBattleSchema },
      { name: StudentProfile.name, schema: StudentProfileSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [SkillBattleController],
  providers: [SkillBattleService],
  exports: [SkillBattleService, MongooseModule],
})
export class SkillBattleModule {}
