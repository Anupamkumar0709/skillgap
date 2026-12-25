export type CourseRecommendation = {
  category: string
  provider: string
  title: string
  duration: string
  difficulty: 'Beginner' | 'Intermediate'
  price: 'Free' | 'Free course, optional certificate'
  url: string
  why: string
  outcome: string
  sourceLabel: string
}

export const courseCatalog: Record<string, CourseRecommendation[]> = {
  Communication: [
    {
      category: 'Communication',
      provider: 'Google',
      title: 'Effective Communication: Writing, Design, and Presentation',
      duration: 'About 4 weeks',
      difficulty: 'Beginner',
      price: 'Free course, optional certificate',
      url: 'https://www.coursera.org/learn/effective-communication',
      why: 'Build structured writing and presentation habits for professional settings.',
      outcome: 'Present ideas clearly and adapt a message to an audience.',
      sourceLabel: 'Coursera course page',
    },
  ],
  'Problem Solving': [
    {
      category: 'Problem Solving',
      provider: 'University of California, Irvine',
      title: 'Problem Solving in the Workplace',
      duration: 'About 3 weeks',
      difficulty: 'Intermediate',
      price: 'Free course, optional certificate',
      url: 'https://www.coursera.org/learn/problem-solving',
      why: 'Practice framing problems, comparing options, and evaluating decisions.',
      outcome: 'Use evidence and structured reasoning to choose a response.',
      sourceLabel: 'Coursera course page',
    },
  ],
  'Digital Literacy': [
    {
      category: 'Digital Literacy',
      provider: 'Google',
      title: 'Foundations of Digital Marketing and E-commerce',
      duration: 'Varies',
      difficulty: 'Beginner',
      price: 'Free course, optional certificate',
      url: 'https://www.coursera.org/google-certificates/digital-marketing-ecommerce-certificate',
      why: 'Develop practical digital-tool confidence and online-information skills.',
      outcome: 'Use digital platforms more safely and effectively for workplace tasks.',
      sourceLabel: 'Coursera catalog',
    },
  ],
  Teamwork: [
    {
      category: 'Teamwork',
      provider: 'University of Colorado Boulder',
      title: 'High Performance Collaboration: Leadership, Teamwork, and Negotiation',
      duration: 'Varies',
      difficulty: 'Intermediate',
      price: 'Free course, optional certificate',
      url: 'https://www.coursera.org/learn/leadership-teamwork',
      why: 'Strengthen feedback, role clarity, collaboration, and negotiation.',
      outcome: 'Contribute productively to team goals and resolve differences constructively.',
      sourceLabel: 'Coursera course page',
    },
  ],
  Adaptability: [
    {
      category: 'Adaptability',
      provider: 'University of Colorado Boulder',
      title: 'Leading with a Growth Mindset',
      duration: 'Varies',
      difficulty: 'Intermediate',
      price: 'Free course, optional certificate',
      url: 'https://www.coursera.org/learn/learning-how-to-learn',
      why: 'Build habits for learning unfamiliar tools and adapting to changing priorities.',
      outcome: 'Create a deliberate plan for unfamiliar or changing work.',
      sourceLabel: 'Coursera course page',
    },
  ],
}

export function getCourseRecommendations(categories: { category: string; percentage: number }[]) {
  return [...categories]
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 3)
    .flatMap((category) =>
      (courseCatalog[category.category] ?? []).map((course) => ({
        ...course,
        priorityScore: category.percentage,
      })),
    )
}
