import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Project, ProjectSchema } from './schemas/project.schema';
import { ProjectFile, ProjectFileSchema } from './schemas/project-file.schema';
import { ProjectReview, ProjectReviewSchema } from './schemas/project-review.schema';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { StudentsModule } from '../students/students.module';

@Module({
  imports: [
    StudentsModule,
    MongooseModule.forFeature([
      { name: Project.name, schema: ProjectSchema },
      { name: ProjectFile.name, schema: ProjectFileSchema },
      { name: ProjectReview.name, schema: ProjectReviewSchema },
      { name: StudentProfile.name, schema: StudentProfileSchema },
    ]),
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService, MongooseModule],
})
export class ProjectsModule {}
