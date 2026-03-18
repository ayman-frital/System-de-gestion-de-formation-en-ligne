export const CATEGORIES = [
  {
    slug: 'informatique',
    title: 'Informatique',
    description:
      'Build strong foundations across systems, networks, and modern software tools—designed for real-world outcomes.',
    image: null,
    apiCategory: 'Informatique',
    subcategories: [
      {
        slug: 'dev-web',
        title: 'Web Development',
        topics: ['HTML & CSS', 'JavaScript', 'React', 'APIs', 'Deployment'],
      },
      {
        slug: 'systemes',
        title: 'Systems & OS',
        topics: ['Linux', 'Processes', 'Filesystems', 'Shell', 'Permissions'],
      },
      {
        slug: 'reseaux',
        title: 'Networking',
        topics: ['TCP/IP', 'DNS', 'HTTP', 'Routing', 'Troubleshooting'],
      },
      {
        slug: 'devops',
        title: 'DevOps Fundamentals',
        topics: ['CI/CD', 'Docker', 'Monitoring', 'Cloud Basics', 'Git'],
      },
    ],
  },
  {
    slug: 'intelligence-artificielle',
    title: 'Intelligence Artificielle',
    description:
      'From core ML concepts to practical AI workflows—learn to build, evaluate, and deploy intelligent systems.',
    image: null,
    apiCategory: 'Intelligence Artificielle',
    subcategories: [
      {
        slug: 'ml',
        title: 'Machine Learning',
        topics: ['Supervised learning', 'Unsupervised learning', 'Metrics', 'Feature engineering'],
      },
      {
        slug: 'dl',
        title: 'Deep Learning',
        topics: ['Neural nets', 'CNNs', 'RNNs', 'Optimization', 'PyTorch/TensorFlow'],
      },
      {
        slug: 'nlp',
        title: 'NLP',
        topics: ['Tokenization', 'Embeddings', 'Transformers', 'Text classification', 'Evaluation'],
      },
      {
        slug: 'genai',
        title: 'Generative AI',
        topics: ['Prompting', 'RAG', 'Fine-tuning', 'Safety', 'Applications'],
      },
      {
        slug: 'mlops',
        title: 'MLOps',
        topics: ['Pipelines', 'Model registry', 'Monitoring', 'Deployment', 'Experiment tracking'],
      },
    ],
  },
  {
    slug: 'bureautique',
    title: 'Bureautique',
    description:
      'Become faster and more confident with the tools used daily in modern teams—spreadsheets, docs, and productivity workflows.',
    image: null,
    apiCategory: 'Bureautique',
    subcategories: [
      { slug: 'excel', title: 'Excel', topics: ['Formulas', 'Pivot tables', 'Charts', 'Cleaning data'] },
      { slug: 'powerpoint', title: 'PowerPoint', topics: ['Storytelling', 'Design', 'Templates', 'Presenting'] },
      { slug: 'word', title: 'Word', topics: ['Styles', 'Formatting', 'Collaboration', 'Exports'] },
      { slug: 'productivite', title: 'Productivity', topics: ['Time management', 'Workflows', 'Automation', 'Shortcuts'] },
    ],
  },
  {
    slug: 'management',
    title: 'Management',
    description:
      'Level up leadership and execution: planning, communication, and delivering outcomes in fast-moving environments.',
    image: null,
    apiCategory: 'Management',
    subcategories: [
      { slug: 'project-management', title: 'Project Management', topics: ['Planning', 'Agile', 'Delivery', 'Risk'] },
      { slug: 'people-leadership', title: 'People Leadership', topics: ['Feedback', 'Hiring', 'Coaching', 'Culture'] },
      { slug: 'strategy', title: 'Strategy', topics: ['Prioritization', 'Roadmaps', 'Goals', 'Decision-making'] },
      { slug: 'operations', title: 'Operations', topics: ['Process', 'KPIs', 'Execution', 'Continuous improvement'] },
    ],
  },
  {
    slug: 'soft-skills',
    title: 'Soft Skills',
    description:
      'Sharpen the skills that compound: communication, collaboration, confidence, and high-impact habits.',
    image: null,
    apiCategory: 'Soft Skills',
    subcategories: [
      { slug: 'communication', title: 'Communication', topics: ['Writing', 'Speaking', 'Meetings', 'Listening'] },
      { slug: 'productivity', title: 'Productivity', topics: ['Focus', 'Habits', 'Planning', 'Systems'] },
      { slug: 'negotiation', title: 'Negotiation', topics: ['Preparation', 'BATNA', 'Persuasion', 'Conflict'] },
      { slug: 'career', title: 'Career Growth', topics: ['CV', 'Interviews', 'Networking', 'Personal brand'] },
    ],
  },
];

export function getCategoryBySlug(slug) {
  if (!slug) return null;
  return CATEGORIES.find((c) => c.slug === slug) || null;
}

export function getCategoryByTitleOrApiCategory(titleOrApiCategory) {
  if (!titleOrApiCategory) return null;
  const needle = String(titleOrApiCategory).trim().toLowerCase();
  if (!needle) return null;
  return (
    CATEGORIES.find((c) => String(c.title).trim().toLowerCase() === needle) ||
    CATEGORIES.find((c) => String(c.apiCategory).trim().toLowerCase() === needle) ||
    null
  );
}

// Normalizes a URL or UI-provided category into the canonical category slug.
// Supports legacy URLs that used category titles temporarily.
export function normalizeCategorySlug(input) {
  if (!input) return '';
  const raw = String(input).trim();
  if (!raw) return '';

  const asSlug = getCategoryBySlug(raw);
  if (asSlug) return asSlug.slug;

  const asTitle = getCategoryByTitleOrApiCategory(raw);
  if (asTitle) return asTitle.slug;

  return '';
}

export function getSubcategoryBySlugs(categorySlug, subcategorySlug) {
  const category = getCategoryBySlug(categorySlug);
  if (!category || !subcategorySlug) return { category, subcategory: null };
  const subcategory = (category.subcategories || []).find((sc) => sc.slug === subcategorySlug) || null;
  return { category, subcategory };
}

