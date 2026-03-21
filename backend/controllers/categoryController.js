const Category = require('../models/Category');
const Subcategory = require('../models/Subcategory');
const Course = require('../models/Course');

/**
 * GET /api/categories
 * Return all categories with their subcategories and course counts.
 */
exports.getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const subcategories = await Subcategory.find()
      .populate('categoryId', 'name slug')
      .sort({ name: 1 })
      .lean();

    const subcategoriesByCategory = {};
    subcategories.forEach((sc) => {
      const cid = sc.categoryId?._id?.toString();
      if (!cid) return;
      if (!subcategoriesByCategory[cid]) subcategoriesByCategory[cid] = [];
      subcategoriesByCategory[cid].push(sc);
    });

    const categoryIds = categories.map((c) => c._id);
    const courseCountByCategory = await Course.aggregate([
      { $match: { categoryId: { $in: categoryIds } } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countByCat = Object.fromEntries(
      courseCountByCategory.map((x) => [x._id.toString(), x.count])
    );

    const courseCountBySubcategory = await Course.aggregate([
      { $match: { subcategoryId: { $exists: true, $ne: null } } },
      { $group: { _id: '$subcategoryId', count: { $sum: 1 } } },
    ]);
    const countBySub = Object.fromEntries(
      courseCountBySubcategory.map((x) => [x._id.toString(), x.count])
    );

    const result = categories.map((cat) => {
      const subs = (subcategoriesByCategory[cat._id.toString()] || []).map(
        (sc) => ({
          _id: sc._id,
          name: sc.name,
          slug: sc.slug,
          description: sc.description || '',
          courseCount: countBySub[sc._id.toString()] ?? 0,
        })
      );
      return {
        _id: cat._id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description || '',
        icon: cat.icon || null,
        subcategories: subs,
        courseCount: countByCat[cat._id.toString()] ?? 0,
      };
    });

    res.status(200).json({ categories: result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * GET /api/categories/:slug
 * Return one category by slug with subcategories and course counts.
 */
exports.getCategoryBySlug = async (req, res) => {
  try {
    const category = await Category.findOne({
      slug: req.params.slug?.toLowerCase().trim(),
    }).lean();

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const subcategories = await Subcategory.find({ categoryId: category._id })
      .sort({ name: 1 })
      .lean();

    const courseCountBySub = await Course.aggregate([
      {
        $match: {
          subcategoryId: {
            $in: subcategories.map((s) => s._id),
          },
        },
      },
      { $group: { _id: '$subcategoryId', count: { $sum: 1 } } },
    ]);
    const countBySub = Object.fromEntries(
      courseCountBySub.map((x) => [x._id.toString(), x.count])
    );

    const totalCourseCount = await Course.countDocuments({
      categoryId: category._id,
    });

    const result = {
      _id: category._id,
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      icon: category.icon || null,
      subcategories: subcategories.map((sc) => ({
        _id: sc._id,
        name: sc.name,
        slug: sc.slug,
        description: sc.description || '',
        courseCount: countBySub[sc._id.toString()] ?? 0,
      })),
      courseCount: totalCourseCount,
    };

    res.status(200).json({ category: result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * POST /api/categories (admin)
 */
exports.createCategory = async (req, res) => {
  try {
    const { name, slug, description, icon } = req.body;
    if (!name || !slug) {
      return res
        .status(400)
        .json({ error: 'Name and slug are required' });
    }

    const normalizedSlug = String(slug).trim().toLowerCase();
    const existing = await Category.findOne({ slug: normalizedSlug });
    if (existing) {
      return res.status(400).json({ error: 'A category with this slug already exists' });
    }

    const category = new Category({
      name: String(name).trim(),
      slug: normalizedSlug,
      description: description != null ? String(description).trim() : '',
      icon: icon != null ? String(icon).trim() || null : null,
    });
    await category.save();

    res.status(201).json({
      message: 'Category created successfully',
      category,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * PUT /api/categories/:id (admin)
 */
exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const { name, slug, description, icon } = req.body;
    if (name !== undefined) category.name = String(name).trim();
    if (slug !== undefined) {
      const normalizedSlug = String(slug).trim().toLowerCase();
      const existing = await Category.findOne({
        slug: normalizedSlug,
        _id: { $ne: req.params.id },
      });
      if (existing) {
        return res.status(400).json({ error: 'Another category with this slug already exists' });
      }
      category.slug = normalizedSlug;
    }
    if (description !== undefined) category.description = String(description).trim();
    if (icon !== undefined) category.icon = String(icon).trim() || null;

    await category.save();

    res.status(200).json({
      message: 'Category updated successfully',
      category,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * DELETE /api/categories/:id (admin)
 */
exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const subCount = await Subcategory.countDocuments({ categoryId: category._id });
    if (subCount > 0) {
      return res
        .status(400)
        .json({
          error: 'Cannot delete category that has subcategories. Delete or reassign subcategories first.',
        });
    }

    await Course.updateMany(
      { categoryId: category._id },
      { $unset: { categoryId: 1, subcategoryId: 1 } }
    );
    await Category.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
