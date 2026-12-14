import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CareerCategory, CareerCategorySchema } from './schemas/career-category.schema';
import {
  CareerRecommendation,
  CareerRecommendationSchema,
} from './schemas/career-recommendation.schema';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { CareersService } from './careers.service';
import { CareersController } from './careers.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CareerCategory.name, schema: CareerCategorySchema },
      { name: CareerRecommendation.name, schema: CareerRecommendationSchema },
      { name: StudentProfile.name, schema: StudentProfileSchema },
    ]),
  ],
  controllers: [CareersController],
  providers: [CareersService],
  exports: [CareersService, MongooseModule],
})
export class CareersModule {}
