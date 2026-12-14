import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as crypto from 'crypto';
import { Project } from './schemas/project.schema';
import { ProjectFile } from './schemas/project-file.schema';
import { ProjectReview } from './schemas/project-review.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { CloudinaryService } from '../common/services/cloudinary.service';
import { AIService } from '../ai/ai.service';
import { StudentsService } from '../students/students.service';
import { ProjectCategory } from '../common/enums/skillmap.enums';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name) private readonly projectModel: Model<Project>,
    @InjectModel(ProjectFile.name) private readonly fileModel: Model<ProjectFile>,
    @InjectModel(ProjectReview.name) private readonly reviewModel: Model<ProjectReview>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    private readonly cloudinaryService: CloudinaryService,
    private readonly aiService: AIService,
    private readonly studentsService: StudentsService,
  ) {}

  async create(
    userId: string,
    dto: {
      title: string;
      description: string;
      category?: ProjectCategory;
      technologies?: string[];
      demonstratedSkills?: string[];
      links?: string[];
      status?: 'draft' | 'in_progress' | 'completed' | 'published';
      isPublic?: boolean;
    },
  ) {
    const shareSlug = `${dto.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${crypto.randomBytes(3).toString('hex')}`;
    const project = await this.projectModel.create({
      userId: new Types.ObjectId(userId),
      ...dto,
      shareSlug,
    });
    await this.studentsService.addXp(userId, 40);
    return project;
  }

  async findAllForUser(userId: string) {
    const uid = new Types.ObjectId(userId);
    const projects = await this.projectModel.find({ userId: uid }).sort({ createdAt: -1 });
    const ids = projects.map((p) => p._id);
    const [files, reviews] = await Promise.all([
      this.fileModel.find({ projectId: { $in: ids } }),
      this.reviewModel.find({ projectId: { $in: ids } }).sort({ createdAt: -1 }),
    ]);
    return projects.map((p) => ({
      ...p.toObject(),
      files: files.filter((f) => f.projectId.toString() === p._id.toString()),
      latestReview: reviews.find((r) => r.projectId.toString() === p._id.toString()) || null,
    }));
  }

  async findOneForUser(userId: string, projectId: string) {
    const project = await this.projectModel.findOne({
      _id: new Types.ObjectId(projectId),
      userId: new Types.ObjectId(userId),
    });
    if (!project) throw new NotFoundException('Project not found');
    const [files, reviews] = await Promise.all([
      this.fileModel.find({ projectId: project._id }),
      this.reviewModel.find({ projectId: project._id }).sort({ createdAt: -1 }),
    ]);
    return { project, files, reviews };
  }

  async findPublicBySlug(shareSlug: string) {
    const project = await this.projectModel.findOne({ shareSlug, isPublic: true });
    if (!project) throw new NotFoundException('Public project not found');
    const profile = await this.profileModel.findOne({ userId: project.userId });
    if (profile && !profile.publicPortfolioEnabled) {
      throw new ForbiddenException('Portfolio is private');
    }
    const [files, latestReview] = await Promise.all([
      this.fileModel.find({ projectId: project._id }),
      this.reviewModel.findOne({ projectId: project._id }).sort({ createdAt: -1 }),
    ]);
    return { project, files, latestReview };
  }

  async update(userId: string, projectId: string, updates: Partial<Project>) {
    const project = await this.projectModel.findOneAndUpdate(
      { _id: new Types.ObjectId(projectId), userId: new Types.ObjectId(userId) },
      { $set: updates },
      { new: true },
    );
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async remove(userId: string, projectId: string) {
    const project = await this.projectModel.findOneAndDelete({
      _id: new Types.ObjectId(projectId),
      userId: new Types.ObjectId(userId),
    });
    if (!project) throw new NotFoundException('Project not found');
    const files = await this.fileModel.find({ projectId: project._id });
    for (const f of files) {
      await this.cloudinaryService.deleteFile(f.publicId, f.isMock);
    }
    await Promise.all([
      this.fileModel.deleteMany({ projectId: project._id }),
      this.reviewModel.deleteMany({ projectId: project._id }),
    ]);
    return { message: 'Project deleted' };
  }

  async uploadFile(userId: string, projectId: string, file: Express.Multer.File) {
    const project = await this.projectModel.findOne({
      _id: new Types.ObjectId(projectId),
      userId: new Types.ObjectId(userId),
    });
    if (!project) throw new NotFoundException('Project not found');

    const fileType: 'image' | 'video' | 'document' = file.mimetype.startsWith('image/')
      ? 'image'
      : file.mimetype.startsWith('video/')
        ? 'video'
        : 'document';

    const resourceType = fileType === 'document' ? 'raw' : fileType;
    const uploaded = await this.cloudinaryService.uploadBuffer(
      file.buffer,
      file.originalname,
      `skillmap/projects/${projectId}`,
      resourceType,
    );

    const savedFile = await this.fileModel.create({
      projectId: project._id,
      userId: new Types.ObjectId(userId),
      filename: file.originalname,
      url: uploaded.url,
      publicId: uploaded.publicId,
      fileType,
      bytes: uploaded.bytes,
      isMock: uploaded.isMock,
    });

    if (fileType === 'image') {
      project.screenshots.push(uploaded.url);
      await project.save();
    }

    return savedFile;
  }

  async analyzeProject(userId: string, projectId: string, language = 'uz') {
    const project = await this.projectModel.findOne({
      _id: new Types.ObjectId(projectId),
      userId: new Types.ObjectId(userId),
    });
    if (!project) throw new NotFoundException('Project not found');

    const fallback = {
      qualityScore: 80,
      qualityFeedback: `Solid ${project.category} project ("${project.title}") with clear goals and relevant technology choices.`,
      skillsDemonstrated:
        project.technologies.length > 0
          ? project.technologies
          : [project.category, 'Problem Solving'],
      possibleImprovements: [
        'Add automated tests and error boundary handling.',
        'Include a detailed README with architecture decisions.',
      ],
      missingFeatures: ['User feedback / analytics tracking', 'Accessibility audit'],
      recommendedNextSteps: [
        'Deploy a live demo and attach screenshots.',
        'Request peer or AI Mentor review on edge cases.',
      ],
      advancedProjectSuggestions: [
        `Build a scalable v2 of "${project.title}" with real-time collaboration.`,
      ],
    };

    const prompt = `Analyze this student project and return constructive feedback.
Title: ${project.title}
Category: ${project.category}
Description: ${project.description}
Technologies: ${project.technologies.join(', ') || 'None specified'}
Status: ${project.status}

Return JSON: { qualityScore: number (0-100), qualityFeedback: string, skillsDemonstrated: string[], possibleImprovements: string[], missingFeatures: string[], recommendedNextSteps: string[], advancedProjectSuggestions: string[] }`;

    const { data, isMock } = await this.aiService.chatJson(
      'You are ZORVIX AI Project Reviewer.',
      prompt,
      fallback,
      language,
    );

    const review = await this.reviewModel.create({
      projectId: project._id,
      userId: new Types.ObjectId(userId),
      ...data,
    });

    await this.studentsService.addXp(userId, 35);
    await this.studentsService.recordSkillProgress(userId, 'Creativity', 6, 20);

    return { review, isMock };
  }
}
