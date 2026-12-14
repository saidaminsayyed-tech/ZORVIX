export enum UserRole {
  STUDENT = 'STUDENT',
  ADMIN = 'ADMIN',
}

export enum KnowledgeLevel {
  BEGINNER = 'Beginner',
  ELEMENTARY = 'Elementary',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced',
}

export enum AppLanguage {
  UZ = 'uz',
  RU = 'ru',
  EN = 'en',
}

export enum ProjectCategory {
  PROGRAMMING = 'Programming',
  DESIGN = 'Design',
  SCIENCE = 'Science',
  BUSINESS = 'Business',
  CREATIVE_WORK = 'Creative Work',
  ENGINEERING = 'Engineering',
  OTHER = 'Other',
}

export enum ChallengeCategory {
  LOGIC_BATTLE = 'Logic Battle',
  CODE_CHALLENGE = 'Code Challenge',
  CREATIVE_MISSION = 'Creative Mission',
  MATH_QUEST = 'Math Quest',
  PROBLEM_SOLVING = 'Problem Solving',
  INNOVATION_CHALLENGE = 'Innovation Challenge',
  KNOWLEDGE_CHALLENGE = 'Knowledge Challenge',
}

export const INTEREST_CATEGORIES = [
  'Programming',
  'Web Development',
  'Mobile Development',
  'Graphic Design',
  'UI/UX Design',
  'Artificial Intelligence',
  'Science',
  'Mathematics',
  'Business',
  'Entrepreneurship',
  'Photography',
  'Video Editing',
  'Sports',
  'Engineering',
  'Architecture',
  'Marketing',
  'Languages',
  'Other',
] as const;

export const SKILL_CATEGORIES = [
  'Programming',
  'Creativity',
  'Design',
  'Mathematics',
  'Communication',
  'Leadership',
  'Problem Solving',
  'Analytical Thinking',
  'Science',
  'Technology',
] as const;
