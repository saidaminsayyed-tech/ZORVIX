import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CareerCategory } from './schemas/career-category.schema';
import { CareerRecommendation } from './schemas/career-recommendation.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { AIService } from '../ai/ai.service';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';

const DEFAULT_CAREERS = [
  {
    slug: 'frontend-developer',
    title: 'Frontend Developer',
    description: 'Build responsive, accessible, and interactive user interfaces for web applications.',
    requiredSkills: ['HTML5', 'CSS3 / Tailwind', 'JavaScript ES6+', 'TypeScript', 'React', 'REST APIs'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'HTML Fundamentals',
      'CSS Fundamentals',
      'Responsive Design',
      'JavaScript Basics',
      'DOM Manipulation',
      'ES6+',
      'React Fundamentals',
      'React Router DOM',
      'API Integration',
      'Advanced React',
      'Real Projects',
    ],
    learningResources: [
      { title: 'MDN Web Docs', url: 'https://developer.mozilla.org', type: 'documentation' },
      { title: 'React Official Docs', url: 'https://react.dev', type: 'documentation' },
    ],
    projectIdeas: ['Personal Portfolio Site', 'Interactive Task Manager', 'Weather & Analytics Dashboard'],
    careerOpportunities: ['Junior Frontend Engineer', 'UI Engineer', 'React Developer'],
    icon: 'Layout',
    relatedInterests: ['web-development', 'ui-ux-design', 'programming'],
  },
  {
    slug: 'backend-developer',
    title: 'Backend Developer',
    description: 'Architect scalable APIs, databases, authentication, and server-side business logic.',
    requiredSkills: ['Node.js / NestJS', 'TypeScript', 'MongoDB / SQL', 'REST & WebSockets', 'Security'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'HTTP & Networking Basics',
      'TypeScript Fundamentals',
      'Node.js Runtime',
      'NestJS Architecture',
      'Database Design (MongoDB)',
      'JWT & OAuth2 Authentication',
      'Caching & Queues',
      'Testing & Deployment',
    ],
    learningResources: [
      { title: 'NestJS Documentation', url: 'https://docs.nestjs.com', type: 'documentation' },
      { title: 'MongoDB University', url: 'https://learn.mongodb.com', type: 'course' },
    ],
    projectIdeas: ['RESTful E-Commerce API', 'Real-time Chat Server', 'Auth & Role Microservice'],
    careerOpportunities: ['Backend Engineer', 'API Architect', 'Node.js Developer'],
    icon: 'Server',
    relatedInterests: ['programming', 'web-development'],
  },
  {
    slug: 'full-stack-developer',
    title: 'Full Stack Developer',
    description: 'Combine frontend craftsmanship with backend architecture to ship complete web products.',
    requiredSkills: ['React', 'TypeScript', 'NestJS / Node.js', 'MongoDB', 'Docker & CI/CD'],
    recommendedLevel: KnowledgeLevel.ELEMENTARY,
    learningRoadmap: [
      'Web Foundations (HTML/CSS/JS)',
      'React & State Management',
      'Backend APIs with NestJS',
      'Database Modeling',
      'Authentication & Security',
      'Full-Stack Deployment',
    ],
    learningResources: [
      { title: 'Full Stack Open', url: 'https://fullstackopen.com', type: 'course' },
    ],
    projectIdeas: ['SaaS Project Tracker', 'Learning Management Platform', 'Marketplace App'],
    careerOpportunities: ['Full Stack Engineer', 'Product Engineer', 'Startup CTO'],
    icon: 'Layers',
    relatedInterests: ['programming', 'web-development', 'entrepreneurship'],
  },
  {
    slug: 'software-engineer',
    title: 'Software Engineer',
    description: 'Solve complex engineering problems using algorithms, data structures, and clean architecture.',
    requiredSkills: ['Algorithms', 'Data Structures', 'System Design', 'Testing', 'Git'],
    recommendedLevel: KnowledgeLevel.INTERMEDIATE,
    learningRoadmap: [
      'Programming Logic',
      'Data Structures & Algorithms',
      'Object-Oriented & Functional Design',
      'Automated Testing',
      'System Architecture',
    ],
    learningResources: [
      { title: 'Refactoring Guru', url: 'https://refactoring.guru', type: 'guide' },
    ],
    projectIdeas: ['CLI Build Tool', 'Distributed Task Scheduler', 'Code Linter'],
    careerOpportunities: ['Software Engineer', 'Systems Developer', 'Platform Engineer'],
    icon: 'Terminal',
    relatedInterests: ['programming', 'engineering', 'mathematics'],
  },
  {
    slug: 'ui-ux-designer',
    title: 'UI/UX Designer',
    description: 'Research user needs and craft intuitive, delightful digital product experiences.',
    requiredSkills: ['Figma', 'User Research', 'Wireframing', 'Design Systems', 'Prototyping'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Design Thinking',
      'Typography & Color Theory',
      'User Flows & Wireframes',
      'Figma Mastery',
      'Interactive Prototyping',
      'Usability Testing',
    ],
    learningResources: [
      { title: 'Figma Learn', url: 'https://help.figma.com', type: 'documentation' },
    ],
    projectIdeas: ['Mobile Banking Redesign', 'EdTech Design System', 'Onboarding Flow Case Study'],
    careerOpportunities: ['Product Designer', 'UX Researcher', 'UI Designer'],
    icon: 'Figma',
    relatedInterests: ['ui-ux-design', 'graphic-design'],
  },
  {
    slug: 'graphic-designer',
    title: 'Graphic Designer',
    description: 'Create memorable brand identities, typography, posters, and visual storytelling.',
    requiredSkills: ['Branding', 'Typography', 'Color Psychology', 'Illustration', 'Layout'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Visual Composition',
      'Color & Typography',
      'Logo & Brand Identity',
      'Digital Illustration',
      'Print & Social Media Assets',
    ],
    learningResources: [{ title: 'Canva Design School', url: 'https://www.canva.com/designschool', type: 'course' }],
    projectIdeas: ['Startup Brand Book', 'Event Poster Series', 'Packaging Design'],
    careerOpportunities: ['Brand Designer', 'Visual Designer', 'Creative Director'],
    icon: 'Palette',
    relatedInterests: ['graphic-design', 'photography'],
  },
  {
    slug: 'data-analyst',
    title: 'Data Analyst',
    description: 'Transform raw data into clear insights, dashboards, and strategic business decisions.',
    requiredSkills: ['SQL', 'Python / Pandas', 'Statistics', 'Data Visualization', 'Excel'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Spreadsheet Analytics',
      'SQL Queries & Joins',
      'Descriptive Statistics',
      'Python Data Analysis',
      'Interactive Dashboards',
    ],
    learningResources: [{ title: 'Kaggle Learn', url: 'https://www.kaggle.com/learn', type: 'course' }],
    projectIdeas: ['Sales KPI Dashboard', 'Customer Churn Analysis', 'Public Transit Trends'],
    careerOpportunities: ['Data Analyst', 'BI Analyst', 'Product Analyst'],
    icon: 'BarChart3',
    relatedInterests: ['mathematics', 'business', 'artificial-intelligence'],
  },
  {
    slug: 'ai-engineer',
    title: 'AI Engineer',
    description: 'Build intelligent applications powered by machine learning, LLMs, and vector systems.',
    requiredSkills: ['Python', 'Machine Learning', 'LLM Integration', 'Prompt Engineering', 'APIs'],
    recommendedLevel: KnowledgeLevel.INTERMEDIATE,
    learningRoadmap: [
      'Python & Linear Algebra',
      'Machine Learning Foundations',
      'Deep Learning Basics',
      'LLM APIs & RAG Systems',
      'AI Evaluation & Safety',
    ],
    learningResources: [{ title: 'OpenAI Platform Docs', url: 'https://platform.openai.com/docs', type: 'documentation' }],
    projectIdeas: ['AI Study Assistant', 'Document Q&A Engine', 'Voice Interview Bot'],
    careerOpportunities: ['AI Engineer', 'ML Engineer', 'Applied AI Developer'],
    icon: 'BrainCircuit',
    relatedInterests: ['artificial-intelligence', 'programming', 'mathematics'],
  },
  {
    slug: 'cybersecurity-specialist',
    title: 'Cybersecurity Specialist',
    description: 'Protect networks, applications, and user data from modern security threats.',
    requiredSkills: ['Networking', 'Linux', 'OWASP Top 10', 'Cryptography', 'Threat Analysis'],
    recommendedLevel: KnowledgeLevel.ELEMENTARY,
    learningRoadmap: [
      'Networking & TCP/IP',
      'Linux Administration',
      'Web Security (OWASP)',
      'Authentication & Encryption',
      'Incident Response',
    ],
    learningResources: [{ title: 'OWASP Foundation', url: 'https://owasp.org', type: 'documentation' }],
    projectIdeas: ['Vulnerability Scanner Lab', 'Secure Auth Audit', 'Network Monitor'],
    careerOpportunities: ['Security Analyst', 'AppSec Engineer', 'SOC Specialist'],
    icon: 'ShieldCheck',
    relatedInterests: ['programming', 'engineering'],
  },
  {
    slug: 'architect',
    title: 'Architect',
    description: 'Design functional, sustainable, and inspiring physical spaces and buildings.',
    requiredSkills: ['Spatial Design', 'CAD / BIM', '3D Modeling', 'Structural Basics', 'Sustainability'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Architectural Drawing',
      'Spatial Composition',
      'CAD & 3D Modeling',
      'Materials & Structures',
      'Sustainable Urban Design',
    ],
    learningResources: [{ title: 'ArchDaily', url: 'https://www.archdaily.com', type: 'guide' }],
    projectIdeas: ['Eco-Friendly Community Center', 'Tiny House Blueprint', 'Campus Redesign'],
    careerOpportunities: ['Architectural Designer', 'Urban Planner', '3D Visualizer'],
    icon: 'Building2',
    relatedInterests: ['architecture', 'engineering', 'graphic-design'],
  },
  {
    slug: 'entrepreneur',
    title: 'Entrepreneur',
    description: 'Identify real-world problems, validate solutions, and build sustainable ventures.',
    requiredSkills: ['Customer Discovery', 'Business Modeling', 'Pitching', 'Finance Basics', 'Leadership'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Problem Discovery',
      'Lean Canvas & MVP',
      'Go-To-Market Strategy',
      'Unit Economics',
      'Team & Fundraising',
    ],
    learningResources: [{ title: 'Y Combinator Startup School', url: 'https://www.startupschool.org', type: 'course' }],
    projectIdeas: ['MVP Landing & Waitlist', 'Local Service Marketplace', 'Pitch Deck'],
    careerOpportunities: ['Startup Founder', 'Product Manager', 'Venture Builder'],
    icon: 'Rocket',
    relatedInterests: ['entrepreneurship', 'business', 'marketing'],
  },
  {
    slug: 'scientist',
    title: 'Scientist',
    description: 'Conduct rigorous experiments, analyze hypotheses, and advance human knowledge.',
    requiredSkills: ['Scientific Method', 'Statistics', 'Research Writing', 'Data Modeling', 'Lab Ethics'],
    recommendedLevel: KnowledgeLevel.ELEMENTARY,
    learningRoadmap: [
      'Scientific Inquiry',
      'Experimental Design',
      'Statistical Analysis',
      'Literature Review',
      'Publishing Findings',
    ],
    learningResources: [{ title: 'Nature Scitable', url: 'https://www.nature.com/scitable', type: 'guide' }],
    projectIdeas: ['Environmental Data Study', 'Simulation Model', 'Research Paper Summary'],
    careerOpportunities: ['Research Scientist', 'Lab Analyst', 'R&D Specialist'],
    icon: 'Atom',
    relatedInterests: ['science', 'mathematics'],
  },
  {
    slug: 'game-developer',
    title: 'Game Developer',
    description: 'Create interactive worlds, game mechanics, physics, and player experiences.',
    requiredSkills: ['C# / C++ / JS', 'Game Loops', '2D/3D Math', 'Physics', 'Level Design'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Programming Basics',
      'Game Loop & Input',
      '2D Physics & Collisions',
      'State & AI Behavior',
      'Polishing & Publishing',
    ],
    learningResources: [{ title: 'Godot Docs', url: 'https://docs.godotengine.org', type: 'documentation' }],
    projectIdeas: ['2D Platformer', 'Puzzle Strategy Game', 'Multiplayer Mini-Arena'],
    careerOpportunities: ['Gameplay Programmer', 'Indie Game Developer', 'Technical Designer'],
    icon: 'Gamepad2',
    relatedInterests: ['programming', 'graphic-design'],
  },
  {
    slug: 'digital-marketer',
    title: 'Digital Marketer',
    description: 'Connect products with audiences through content, SEO, analytics, and growth campaigns.',
    requiredSkills: ['SEO', 'Content Strategy', 'Social Media', 'Analytics', 'Copywriting'],
    recommendedLevel: KnowledgeLevel.BEGINNER,
    learningRoadmap: [
      'Marketing Fundamentals',
      'Audience & Positioning',
      'Content & Copywriting',
      'SEO & Performance Ads',
      'Conversion Analytics',
    ],
    learningResources: [{ title: 'Google Digital Garage', url: 'https://skillshop.exceedlms.com', type: 'course' }],
    projectIdeas: ['Product Launch Campaign', 'SEO Audit Report', 'Social Content Calendar'],
    careerOpportunities: ['Growth Marketer', 'SEO Specialist', 'Brand Strategist'],
    icon: 'Megaphone',
    relatedInterests: ['marketing', 'business', 'video-editing'],
  },
];

@Injectable()
export class CareersService implements OnModuleInit {
  constructor(
    @InjectModel(CareerCategory.name) private readonly careerModel: Model<CareerCategory>,
    @InjectModel(CareerRecommendation.name)
    private readonly recommendationModel: Model<CareerRecommendation>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    private readonly aiService: AIService,
  ) {}

  async onModuleInit() {
    for (const career of DEFAULT_CAREERS) {
      await this.careerModel.updateOne(
        { slug: career.slug },
        { $setOnInsert: career },
        { upsert: true },
      );
    }
  }

  async findAll(search?: string) {
    const filter: any = { isActive: true };
    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }
    return this.careerModel.find(filter).sort({ title: 1 });
  }

  async findBySlug(slug: string) {
    const career = await this.careerModel.findOne({ slug });
    if (!career) throw new NotFoundException('Career not found');
    return career;
  }

  async selectCareer(userId: string, careerSlug: string) {
    const career = await this.findBySlug(careerSlug);
    const profile = await this.profileModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $set: { selectedCareer: career.title } },
      { new: true, upsert: true },
    );
    return { career, profile };
  }

  async recommendCareers(userId: string, language = 'uz') {
    const profile = await this.profileModel.findOne({ userId: new Types.ObjectId(userId) });
    const interests = profile?.selectedInterests || [];
    const allCareers = await this.findAll();

    const normalizedInterests = interests.map((interest) => interest.toLowerCase());
    const rankedCareers = [...allCareers].sort((a, b) => {
      const aScore = (a.relatedInterests || []).filter((interest) =>
        normalizedInterests.some((selected) =>
          selected.includes(interest) || interest.includes(selected),
        ),
      ).length;
      const bScore = (b.relatedInterests || []).filter((interest) =>
        normalizedInterests.some((selected) =>
          selected.includes(interest) || interest.includes(selected),
        ),
      ).length;
      return bScore - aScore;
    });
    const fallbackCareers = rankedCareers.slice(0, 5);

    const fallback = {
      recommendations: fallbackCareers.map((c, idx) => ({
        careerSlug: c.slug,
        careerTitle: c.title,
        matchScore: 88 - idx * 6,
        rationale: `Matches your interest profile and provides a structured ${c.recommendedLevel} entry path.`,
        nextSteps: c.learningRoadmap.slice(0, 3),
      })),
    };

    const { data, isMock } = await this.aiService.chatJson(
      'Suggest exactly 5 exploratory career directions based on student interests and level. Keep them exploratory, never definitive.',
      `Student interests: ${interests.join(', ') || 'General'}. Level: ${profile?.knowledgeLevel || 'Beginner'}. Available career slugs: ${allCareers.map((c) => c.slug).join(', ')}. Return JSON { recommendations: [{ careerSlug, careerTitle, matchScore, rationale, nextSteps: string[] }] } with exactly 5 recommendations.`,
      fallback,
      language,
    );

    const careerBySlug = new Map(allCareers.map((career) => [career.slug, career]));
    const seenSlugs = new Set<string>();
    const normalizedRecommendations = (data.recommendations || [])
      .filter((recommendation: any) => careerBySlug.has(recommendation.careerSlug))
      .filter((recommendation: any) => {
        if (seenSlugs.has(recommendation.careerSlug)) return false;
        seenSlugs.add(recommendation.careerSlug);
        return true;
      })
      .slice(0, 5);

    for (const career of fallbackCareers) {
      if (normalizedRecommendations.length >= 5) break;
      if (seenSlugs.has(career.slug)) continue;
      normalizedRecommendations.push({
        careerSlug: career.slug,
        careerTitle: career.title,
        matchScore: Math.max(70, 88 - normalizedRecommendations.length * 6),
        rationale: `Matches your selected interests and provides a structured ${career.recommendedLevel} learning path.`,
        nextSteps: career.learningRoadmap.slice(0, 3),
      });
      seenSlugs.add(career.slug);
    }

    const uid = new Types.ObjectId(userId);
    await this.recommendationModel.deleteMany({ userId: uid });
    const saved = await this.recommendationModel.insertMany(
      normalizedRecommendations.map((rec) => ({
        userId: uid,
        ...rec,
        exploratoryNote: 'Exploratory suggestion — not a definitive career decision.',
      })),
    );

    return { recommendations: saved, isMock };
  }
}
