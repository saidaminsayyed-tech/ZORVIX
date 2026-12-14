import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Interest } from './schemas/interest.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { AIService } from '../ai/ai.service';

const DEFAULT_INTERESTS = [
  {
    slug: 'programming',
    name: 'Programming',
    description: 'Build software, algorithms, and automation tools.',
    icon: 'Code2',
    gradient: 'from-violet-600 to-indigo-600',
    relatedCareers: ['software-engineer', 'backend-developer', 'full-stack-developer'],
    translations: {
      uz: { name: 'Dasturlash', description: 'Dasturlar, algoritmlar va avtomatlashtirish vositalarini yarating.' },
      ru: { name: 'Программирование', description: 'Создавайте программы, алгоритмы и инструменты автоматизации.' },
    },
  },
  {
    slug: 'web-development',
    name: 'Web Development',
    description: 'Create modern websites, web apps, and interactive interfaces.',
    icon: 'Globe',
    gradient: 'from-blue-600 to-cyan-500',
    relatedCareers: ['frontend-developer', 'backend-developer', 'full-stack-developer'],
    translations: {
      uz: { name: 'Veb dasturlash', description: 'Zamonaviy veb-saytlar va veb-ilovalarni yarating.' },
      ru: { name: 'Веб-разработка', description: 'Создавайте современные сайты и веб-приложения.' },
    },
  },
  {
    slug: 'mobile-development',
    name: 'Mobile Development',
    description: 'Design and build iOS and Android mobile applications.',
    icon: 'Smartphone',
    gradient: 'from-emerald-500 to-teal-600',
    relatedCareers: ['software-engineer', 'full-stack-developer'],
    translations: {
      uz: { name: 'Mobil dasturlash', description: 'iOS va Android mobil ilovalarini yarating.' },
      ru: { name: 'Мобильная разработка', description: 'Создавайте приложения для iOS и Android.' },
    },
  },
  {
    slug: 'graphic-design',
    name: 'Graphic Design',
    description: 'Craft visual identities, branding, and digital illustrations.',
    icon: 'Palette',
    gradient: 'from-pink-500 to-rose-600',
    relatedCareers: ['graphic-designer', 'ui-ux-designer'],
    translations: {
      uz: { name: 'Grafik dizayn', description: 'Brending, vizual uslub va raqamli illyustratsiyalar yarating.' },
      ru: { name: 'Графический дизайн', description: 'Создавайте визуальные бренды и иллюстрации.' },
    },
  },
  {
    slug: 'ui-ux-design',
    name: 'UI/UX Design',
    description: 'Design intuitive user experiences and digital product interfaces.',
    icon: 'Layers',
    gradient: 'from-purple-500 to-pink-600',
    relatedCareers: ['ui-ux-designer', 'frontend-developer'],
    translations: {
      uz: { name: 'UI/UX Dizayn', description: 'Qulay foydalanuvchi interfeyslari va tajribasini loyihalang.' },
      ru: { name: 'UI/UX Дизайн', description: 'Проектируйте удобные пользовательские интерфейсы.' },
    },
  },
  {
    slug: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    description: 'Explore machine learning, neural networks, and AI systems.',
    icon: 'BrainCircuit',
    gradient: 'from-indigo-600 to-purple-700',
    relatedCareers: ['ai-engineer', 'data-analyst', 'scientist'],
    translations: {
      uz: { name: "Sun'iy intellekt", description: "Mashinali o'qitish va neyron tarmoqlarni o'rganing." },
      ru: { name: 'Искусственный интеллект', description: 'Изучайте машинное обучение и нейросети.' },
    },
  },
  {
    slug: 'science',
    name: 'Science',
    description: 'Investigate physics, biology, chemistry, and scientific research.',
    icon: 'Atom',
    gradient: 'from-cyan-500 to-blue-600',
    relatedCareers: ['scientist', 'data-analyst'],
    translations: {
      uz: { name: 'Fan va tadqiqot', description: 'Fizika, biologiya, kimyo va ilmiy izlanishlarni o‘rganing.' },
      ru: { name: 'Наука', description: 'Исследуйте физику, биологию, химию и научные методы.' },
    },
  },
  {
    slug: 'mathematics',
    name: 'Mathematics',
    description: 'Master logic, calculus, statistics, and analytical problem solving.',
    icon: 'Sigma',
    gradient: 'from-amber-500 to-orange-600',
    relatedCareers: ['data-analyst', 'ai-engineer', 'scientist'],
    translations: {
      uz: { name: 'Matematika', description: 'Mantiq, statistika va analitik fikrlashni rivojlantiring.' },
      ru: { name: 'Математика', description: 'Осваивайте логику, статистику и аналитический анализ.' },
    },
  },
  {
    slug: 'business',
    name: 'Business',
    description: 'Learn management, finance, strategy, and operations.',
    icon: 'Briefcase',
    gradient: 'from-slate-600 to-slate-800',
    relatedCareers: ['entrepreneur', 'digital-marketer'],
    translations: {
      uz: { name: 'Biznes', description: 'Boshqaruv, moliya va biznes strategiyalarini o‘rganing.' },
      ru: { name: 'Бизнес', description: 'Изучайте управление, финансы и бизнес-стратегию.' },
    },
  },
  {
    slug: 'entrepreneurship',
    name: 'Entrepreneurship',
    description: 'Launch startups, validate ideas, and build impactful ventures.',
    icon: 'Rocket',
    gradient: 'from-orange-500 to-red-600',
    relatedCareers: ['entrepreneur'],
    translations: {
      uz: { name: 'Tadbirkorlik', description: 'Startaplar yarating va g‘oyalarni biznesga aylantiring.' },
      ru: { name: 'Предпринимательство', description: 'Запускайте стартапы и развивайте свои проекты.' },
    },
  },
  {
    slug: 'photography',
    name: 'Photography',
    description: 'Capture compelling stories through composition and lighting.',
    icon: 'Camera',
    gradient: 'from-stone-600 to-neutral-800',
    relatedCareers: ['graphic-designer'],
    translations: {
      uz: { name: 'Fotografiya', description: 'Kompozitsiya va yorug‘lik orqali ta’sirli kadrlar yarating.' },
      ru: { name: 'Фотография', description: 'Осваивайте композицию, свет и визуальное искусство.' },
    },
  },
  {
    slug: 'video-editing',
    name: 'Video Editing',
    description: 'Produce, edit, and color-grade engaging video content.',
    icon: 'Film',
    gradient: 'from-red-500 to-pink-600',
    relatedCareers: ['digital-marketer', 'graphic-designer'],
    translations: {
      uz: { name: 'Video montaj', description: 'Sifatli video kontent va montaj san’atini o‘rganing.' },
      ru: { name: 'Видеомонтаж', description: 'Создавайте и монтируйте профессиональные видео.' },
    },
  },
  {
    slug: 'sports',
    name: 'Sports',
    description: 'Develop athletic discipline, teamwork, and sports analytics.',
    icon: 'Trophy',
    gradient: 'from-green-500 to-emerald-600',
    relatedCareers: ['entrepreneur'],
    translations: {
      uz: { name: 'Sport', description: 'Jismoniy chidamlilik, jamoaviylik va sport tahlilini rivojlantiring.' },
      ru: { name: 'Спорт', description: 'Развивайте дисциплину, командный дух и спортивную аналитику.' },
    },
  },
  {
    slug: 'engineering',
    name: 'Engineering',
    description: 'Design hardware, robotics, and real-world systems.',
    icon: 'Cpu',
    gradient: 'from-sky-600 to-blue-700',
    relatedCareers: ['software-engineer', 'architect'],
    translations: {
      uz: { name: 'Muhandislik', description: 'Robototexnika va texnik tizimlarni loyihalang.' },
      ru: { name: 'Инженерия', description: 'Проектируйте инженерные и технические системы.' },
    },
  },
  {
    slug: 'architecture',
    name: 'Architecture',
    description: 'Plan sustainable buildings, spaces, and urban environments.',
    icon: 'Building2',
    gradient: 'from-teal-600 to-cyan-700',
    relatedCareers: ['architect'],
    translations: {
      uz: { name: 'Arxitektura', description: 'Zamonaviy binolar va shahar muhitini loyihalang.' },
      ru: { name: 'Архитектура', description: 'Проектируйте здания и современные пространства.' },
    },
  },
  {
    slug: 'marketing',
    name: 'Marketing',
    description: 'Grow audiences through digital campaigns, SEO, and storytelling.',
    icon: 'Megaphone',
    gradient: 'from-fuchsia-500 to-purple-600',
    relatedCareers: ['digital-marketer', 'entrepreneur'],
    translations: {
      uz: { name: 'Marketing', description: 'Raqamli kampaniyalar va brend targ‘ibotini o‘rganing.' },
      ru: { name: 'Маркетинг', description: 'Продвигайте продукты через цифровой маркетинг.' },
    },
  },
  {
    slug: 'languages',
    name: 'Languages',
    description: 'Master global communication, fluency, and cultural literacy.',
    icon: 'Languages',
    gradient: 'from-indigo-500 to-blue-500',
    relatedCareers: ['digital-marketer', 'entrepreneur'],
    translations: {
      uz: { name: 'Tillar', description: 'Xorijiy tillar va muloqot mahoratini oshiring.' },
      ru: { name: 'Языки', description: 'Изучайте иностранные языки и деловую коммуникацию.' },
    },
  },
  {
    slug: 'other',
    name: 'Other',
    description: 'Explore unique interdisciplinary topics and personal passions.',
    icon: 'Sparkles',
    gradient: 'from-violet-500 to-fuchsia-500',
    relatedCareers: ['entrepreneur'],
    translations: {
      uz: { name: 'Boshqa', description: 'Boshqa qiziqarli yo‘nalishlar va shaxsiy qiziqishlar.' },
      ru: { name: 'Другое', description: 'Другие направления и персональные интересы.' },
    },
  },
];

@Injectable()
export class InterestsService implements OnModuleInit {
  constructor(
    @InjectModel(Interest.name) private readonly interestModel: Model<Interest>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    private readonly aiService: AIService,
  ) {}

  async onModuleInit() {
    for (const item of DEFAULT_INTERESTS) {
      await this.interestModel.updateOne(
        { slug: item.slug },
        { $setOnInsert: item },
        { upsert: true },
      );
    }
  }

  async findAll(search?: string) {
    const filter: any = { isActive: true, isCustom: { $ne: true } };
    if (search && search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }
    return this.interestModel.find(filter).sort({ isCustom: 1, name: 1 });
  }

  async saveUserInterests(userId: string, selectedInterests: string[], customInterests: string[] = []) {
    const uid = new Types.ObjectId(userId);
    const profile = await this.profileModel.findOneAndUpdate(
      { userId: uid },
      {
        $set: {
          selectedInterests,
          customInterests,
        },
      },
      { new: true, upsert: true },
    );
    return profile;
  }

  async recommendInterests(userId: string, language = 'uz') {
    const profile = await this.profileModel.findOne({ userId: new Types.ObjectId(userId) });
    const current = profile?.selectedInterests || [];
    const fallback = {
      recommended: [
        { name: 'Artificial Intelligence', reason: 'High synergy with modern digital skills.' },
        { name: 'UI/UX Design', reason: 'Combines creativity with technology.' },
        { name: 'Entrepreneurship', reason: 'Helps turn ideas into real projects.' },
      ],
    };

    const { data, isMock } = await this.aiService.chatJson(
      'Recommend 3-4 new interest areas that complement the student current interests.',
      `Current interests: ${current.join(', ') || 'None selected yet'}. Return JSON { recommended: [{ name: string, reason: string }] }.`,
      fallback,
      language,
    );

    return { ...data, isMock };
  }
}
