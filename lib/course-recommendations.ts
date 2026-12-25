export type CourseRecommendation = {
  category: string
  provider: string
  title: string
  duration: string
  difficulty: 'Beginner' | 'Intermediate'
  price: string
  url: string
  why: string
  outcome: string
  sourceLabel: string
}

export const courseCatalog: Record<string, CourseRecommendation[]> = {
  Communication: [
    {
      category: 'Communication',
      provider: 'University of Pennsylvania',
      title: 'Improving Communication Skills',
      duration: 'About 1 week (10 hours)',
      difficulty: 'Beginner',
      price: 'Check Coursera for current price and certificate options',
      url: 'https://www.coursera.org/learn/wharton-communication-skills',
      why: 'Build structured writing and presentation habits for professional settings.',
      outcome: 'Present ideas clearly and adapt a message to an audience.',
      sourceLabel: 'Coursera course page',
    },
  ],
  'Problem Solving': [
    {
      category: 'Problem Solving',
      provider: 'University of California, Irvine',
      title: 'Effective Problem-Solving and Decision-Making',
      duration: 'About 8 hours',
      difficulty: 'Beginner',
      price: 'Check Coursera for current price and certificate options',
      url: 'https://www.coursera.org/learn/problem-solving',
      why: 'Practice framing problems, comparing options, and evaluating decisions.',
      outcome: 'Use evidence and structured reasoning to choose a response.',
      sourceLabel: 'Coursera course page',
    },
  ],
  'Digital Literacy': [
    {
      category: 'Digital Literacy',
      provider: 'The University of Sydney',
      title: 'Information & Digital Literacy for University Success',
      duration: 'About 4 weeks (10 hours per week)',
      difficulty: 'Beginner',
      price: 'Check Coursera for current price and certificate options',
      url: 'https://www.coursera.org/learn/digital-literacy',
      why: 'Develop practical digital-tool confidence and online-information skills.',
      outcome: 'Use digital platforms more safely and effectively for workplace tasks.',
      sourceLabel: 'Coursera course page',
    },
  ],
  Teamwork: [
    {
      category: 'Teamwork',
      provider: 'University of Colorado Boulder',
      title: 'Teamwork Skills: Communicating Effectively in Groups',
      duration: 'About 1 week (10 hours)',
      difficulty: 'Beginner',
      price: 'Check Coursera for current price and certificate options',
      url: 'https://www.coursera.org/learn/teamwork-skills-effective-communication',
      why: 'Strengthen feedback, role clarity, collaboration, and negotiation.',
      outcome: 'Contribute productively to team goals and resolve differences constructively.',
      sourceLabel: 'Coursera course page',
    },
  ],
  Adaptability: [
    {
      category: 'Adaptability',
      provider: 'Deep Teaching Solutions',
      title: 'Learning How to Learn: Powerful Mental Tools to Help You Master Tough Subjects',
      duration: 'About 2 weeks (10 hours per week)',
      difficulty: 'Beginner',
      price: 'Check Coursera for current price and certificate options',
      url: 'https://www.coursera.org/learn/learning-how-to-learn',
      why: 'Build habits for learning unfamiliar tools and adapting to changing priorities.',
      outcome: 'Create a deliberate plan for unfamiliar or changing work.',
      sourceLabel: 'Coursera course page',
    },
  ],
}

const categoryAliases: Record<string, keyof typeof courseCatalog> = {
  'problem solving & critical thinking': 'Problem Solving',
  'teamwork & collaboration': 'Teamwork',
  'adaptability & learning': 'Adaptability',
}

export function getCourseRecommendations(categories: { category: string; percentage: number }[]) {
  return [...categories]
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 3)
    .flatMap((category) => {
      const canonicalCategory = categoryAliases[category.category.trim().toLowerCase()] ?? category.category
      return (courseCatalog[canonicalCategory] ?? []).map((course) => ({
        ...course,
        category: category.category,
        priorityScore: category.percentage,
      }))
    })
}
