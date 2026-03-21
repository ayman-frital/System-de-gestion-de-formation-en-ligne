/**
 * Seed categories and subcategories (M2I-style structure).
 * Run: node scripts/seedCategories.js (from backend directory)
 * Requires: MONGODB_URI or default localhost
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const Category = require('../models/Category');
const Subcategory = require('../models/Subcategory');
const Course = require('../models/Course');

const SEED_DATA = [
  {
    name: 'Development',
    slug: 'development',
    description: 'Build strong foundations across systems, networks, and modern software tools—designed for real-world outcomes.',
    icon: 'code',
    subcategories: [
      { name: 'Web Development', slug: 'dev-web', description: 'HTML, CSS, JavaScript, React, APIs, Deployment' },
      { name: 'Systems & OS', slug: 'systemes', description: 'Linux, Processes, Filesystems, Shell, Permissions' },
      { name: 'Networking', slug: 'reseaux', description: 'TCP/IP, DNS, HTTP, Routing, Troubleshooting' },
      { name: 'DevOps Fundamentals', slug: 'devops', description: 'CI/CD, Docker, Monitoring, Cloud Basics, Git' },
    ],
  },
  {
    name: 'Data & AI',
    slug: 'data-ai',
    description: 'From core ML concepts to practical AI workflows—learn to build, evaluate, and deploy intelligent systems.',
    icon: 'chart',
    subcategories: [
      { name: 'Machine Learning', slug: 'ml', description: 'Supervised learning, Unsupervised learning, Metrics, Feature engineering' },
      { name: 'Deep Learning', slug: 'dl', description: 'Neural nets, CNNs, RNNs, Optimization, PyTorch/TensorFlow' },
      { name: 'NLP', slug: 'nlp', description: 'Tokenization, Embeddings, Transformers, Text classification' },
      { name: 'Generative AI', slug: 'genai', description: 'Prompting, RAG, Fine-tuning, Safety, Applications' },
      { name: 'MLOps', slug: 'mlops', description: 'Pipelines, Model registry, Monitoring, Deployment' },
    ],
  },
  {
    name: 'Bureautique',
    slug: 'bureautique',
    description: 'Become faster and more confident with the tools used daily in modern teams.',
    icon: 'document',
    subcategories: [
      { name: 'Excel', slug: 'excel', description: 'Formulas, Pivot tables, Charts, Cleaning data' },
      { name: 'PowerPoint', slug: 'powerpoint', description: 'Storytelling, Design, Templates, Presenting' },
      { name: 'Word', slug: 'word', description: 'Styles, Formatting, Collaboration, Exports' },
      { name: 'Productivity', slug: 'productivite', description: 'Time management, Workflows, Automation' },
    ],
  },
  {
    name: 'Management',
    slug: 'management',
    description: 'Level up leadership and execution: planning, communication, and delivering outcomes.',
    icon: 'users',
    subcategories: [
      { name: 'Project Management', slug: 'project-management', description: 'Planning, Agile, Delivery, Risk' },
      { name: 'People Leadership', slug: 'people-leadership', description: 'Feedback, Hiring, Coaching, Culture' },
      { name: 'Strategy', slug: 'strategy', description: 'Prioritization, Roadmaps, Goals, Decision-making' },
      { name: 'Operations', slug: 'operations', description: 'Process, KPIs, Execution, Continuous improvement' },
    ],
  },
  {
    name: 'Soft Skills',
    slug: 'soft-skills',
    description: 'Sharpen the skills that compound: communication, collaboration, confidence, and high-impact habits.',
    icon: 'chat',
    subcategories: [
      { name: 'Communication', slug: 'communication', description: 'Writing, Speaking, Meetings, Listening' },
      { name: 'Productivity', slug: 'productivity', description: 'Focus, Habits, Planning, Systems' },
      { name: 'Negotiation', slug: 'negotiation', description: 'Preparation, BATNA, Persuasion, Conflict' },
      { name: 'Career Growth', slug: 'career', description: 'CV, Interviews, Networking, Personal brand' },
    ],
  },
  // Legacy slugs for backward compatibility with existing frontend/URLs
  {
    name: 'Informatique',
    slug: 'informatique',
    description: 'Build strong foundations across systems, networks, and modern software tools.',
    icon: 'code',
    subcategories: [
      { name: 'Web Development', slug: 'dev-web', description: 'Web dev' },
      { name: 'Systems & OS', slug: 'systemes', description: 'Systems' },
      { name: 'Networking', slug: 'reseaux', description: 'Networking' },
      { name: 'DevOps Fundamentals', slug: 'devops', description: 'DevOps' },
    ],
  },
  {
    name: 'Intelligence Artificielle',
    slug: 'intelligence-artificielle',
    description: 'From core ML concepts to practical AI workflows.',
    icon: 'chart',
    subcategories: [
      { name: 'Machine Learning', slug: 'ml', description: 'ML' },
      { name: 'Deep Learning', slug: 'dl', description: 'DL' },
      { name: 'NLP', slug: 'nlp', description: 'NLP' },
      { name: 'Generative AI', slug: 'genai', description: 'GenAI' },
      { name: 'MLOps', slug: 'mlops', description: 'MLOps' },
    ],
  },
];

async function seed() {
  await connectDB();

  const categoryIdsBySlug = {};
  const subcategoryIdsBySlug = {}; // first occurrence wins for global slug

  for (const cat of SEED_DATA) {
    let category = await Category.findOne({ slug: cat.slug });
    if (!category) {
      category = await Category.create({
        name: cat.name,
        slug: cat.slug,
        description: cat.description || '',
        icon: cat.icon || null,
      });
      console.log('Created category:', category.slug);
    }
    categoryIdsBySlug[cat.slug] = category._id;

    for (const sub of cat.subcategories) {
      let subcategory = await Subcategory.findOne({
        categoryId: category._id,
        slug: sub.slug,
      });
      if (!subcategory) {
        subcategory = await Subcategory.create({
          name: sub.name,
          slug: sub.slug,
          categoryId: category._id,
          description: sub.description || '',
        });
        console.log('  Created subcategory:', sub.slug, 'in', cat.slug);
      }
      const key = `${cat.slug}/${sub.slug}`;
      subcategoryIdsBySlug[key] = subcategory._id;
      if (!subcategoryIdsBySlug[sub.slug]) subcategoryIdsBySlug[sub.slug] = subcategory._id;
    }
  }

  // Optionally link existing courses by legacy category string to new categoryId/subcategoryId
  const courses = await Course.find({
    $or: [
      { categoryId: { $in: [null, undefined] } },
      { subcategoryId: { $in: [null, undefined] } },
    ],
  }).lean();

  const slugToCat = {};
  const catIdToSlug = {};
  const slugToSub = {};
  for (const c of await Category.find().lean()) {
    slugToCat[c.slug] = c._id;
    catIdToSlug[c._id.toString()] = c.slug;
  }
  for (const s of await Subcategory.find().populate('categoryId').lean()) {
    const catSlug = s.categoryId?.slug;
    if (catSlug) slugToSub[`${catSlug}/${s.slug}`] = s._id;
  }

  const normalize = (s) => (s || '').toLowerCase().trim().replace(/\s+/g, '-');
  let updated = 0;
  for (const course of courses) {
    const legacyCategory = (course.category || '').trim();
    const legacySub = (course.subcategorySlug || '').trim().toLowerCase();
    const catSlug = normalize(legacyCategory);
    const categoryId = course.categoryId || slugToCat[catSlug] || slugToCat[legacyCategory?.toLowerCase()];
    const resolvedCatSlug = categoryId ? catIdToSlug[categoryId.toString()] : null;
    const key = resolvedCatSlug && legacySub ? `${resolvedCatSlug}/${legacySub}` : null;
    const subcategoryId = course.subcategoryId || (key && slugToSub[key]);
    if (categoryId || subcategoryId) {
      await Course.updateOne(
        { _id: course._id },
        {
          ...(categoryId && { categoryId }),
          ...(subcategoryId && { subcategoryId }),
        }
      );
      updated++;
    }
  }
  if (updated > 0) console.log('Linked', updated, 'existing courses to categories/subcategories.');

  console.log('Seed done.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
