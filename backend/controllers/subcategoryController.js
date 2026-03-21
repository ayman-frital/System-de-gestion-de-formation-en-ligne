const Subcategory = require('../models/Subcategory');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Review = require('../models/Review');

/**
 * GET /api/subcategories/:slug
 * Return subcategory by slug (globally unique) with parent category and courses.
 * If slug is not globally unique, we look up by categorySlug + subcategorySlug from route.
 */
exports.getSubcategoryBySlug = async (req, res) => {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const categorySlug = req.params.categorySlug?.toLowerCase().trim();

    let subcategory;
    if (categorySlug) {
      const category = await Category.findOne({ slug: categorySlug }).lean();
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      subcategory = await Subcategory.findOne({
        categoryId: category._id,
        slug,
      })
        .populate('categoryId', 'name slug description icon')
        .lean();
    } else {
      subcategory = await Subcategory.findOne({ slug })
        .populate('categoryId', 'name slug description icon')
        .lean();
    }

    if (!subcategory) {
      return res.status(404).json({ error: 'Subcategory not found' });
    }

    const courses = await Course.find({
      subcategoryId: subcategory._id,
      isPublished: true,
    })
      .populate('instructor', 'name email')
      .select('-students')
      .sort({ updatedAt: -1 })
      .lean();

    const courseIds = courses.map((c) => c._id);
    const reviewStats = await Review.aggregate([
      { $match: { course: { $in: courseIds } } },
      {
        $group: {
          _id: '$course',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]);
    const statsMap = Object.fromEntries(
      reviewStats.map((s) => [
        s._id.toString(),
        {
          averageRating: s.averageRating,
          totalReviews: s.totalReviews,
        },
      ])
    );

    const coursesWithStats = courses.map((c) => {
      const stats = statsMap[c._id.toString()];
      return {
        ...c,
        averageRating: stats?.averageRating ?? null,
        totalReviews: stats?.totalReviews ?? 0,
      };
    });

    const category = subcategory.categoryId;
    res.status(200).json({
      subcategory: {
        _id: subcategory._id,
        name: subcategory.name,
        slug: subcategory.slug,
        description: subcategory.description || '',
        category: category
          ? {
              _id: category._id,
              name: category.name,
              slug: category.slug,
              description: category.description || '',
              icon: category.icon || null,
            }
          : null,
      },
      courses: coursesWithStats,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * POST /api/subcategories (admin)
 */
exports.createSubcategory = async (req, res) => {
  try {
    const { name, slug, categoryId, description } = req.body;
    if (!name || !slug || !categoryId) {
      return res
        .status(400)
        .json({ error: 'Name, slug, and categoryId are required' });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(400).json({ error: 'Category not found' });
    }

    const normalizedSlug = String(slug).trim().toLowerCase();
    const existing = await Subcategory.findOne({
      categoryId,
      slug: normalizedSlug,
    });
    if (existing) {
      return res
        .status(400)
        .json({ error: 'A subcategory with this slug already exists in this category' });
    }

    const subcategory = new Subcategory({
      name: String(name).trim(),
      slug: normalizedSlug,
      categoryId,
      description: description != null ? String(description).trim() : '',
    });
    await subcategory.save();
    await subcategory.populate('categoryId', 'name slug');

    res.status(201).json({
      message: 'Subcategory created successfully',
      subcategory,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * PUT /api/subcategories/:id (admin)
 */
exports.updateSubcategory = async (req, res) => {
  try {
    const subcategory = await Subcategory.findById(req.params.id);
    if (!subcategory) {
      return res.status(404).json({ error: 'Subcategory not found' });
    }

    const { name, slug, categoryId, description } = req.body;
    if (name !== undefined) subcategory.name = String(name).trim();
    if (slug !== undefined) {
      const normalizedSlug = String(slug).trim().toLowerCase();
      const existing = await Subcategory.findOne({
        categoryId: subcategory.categoryId,
        slug: normalizedSlug,
        _id: { $ne: req.params.id },
      });
      if (existing) {
        return res
          .status(400)
          .json({ error: 'Another subcategory in this category already has this slug' });
      }
      subcategory.slug = normalizedSlug;
    }
    if (categoryId !== undefined) {
      const cat = await Category.findById(categoryId);
      if (!cat) return res.status(400).json({ error: 'Category not found' });
      subcategory.categoryId = categoryId;
    }
    if (description !== undefined) subcategory.description = String(description).trim();

    await subcategory.save();

    res.status(200).json({
      message: 'Subcategory updated successfully',
      subcategory,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * DELETE /api/subcategories/:id (admin)
 */
exports.deleteSubcategory = async (req, res) => {
  try {
    const subcategory = await Subcategory.findById(req.params.id);
    if (!subcategory) {
      return res.status(404).json({ error: 'Subcategory not found' });
    }

    await Course.updateMany(
      { subcategoryId: subcategory._id },
      { $unset: { subcategoryId: 1 } }
    );
    await Subcategory.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: 'Subcategory deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
