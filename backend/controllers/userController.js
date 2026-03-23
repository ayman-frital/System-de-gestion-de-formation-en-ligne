const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');

// Keep in sync with `models/User.js` email `match` pattern
const EMAIL_RE = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

function serializeUser(doc) {
  if (!doc) return null;
  const o = doc.toObject ? doc.toObject({ virtuals: true }) : { ...doc };
  delete o.password;
  return {
    id: o._id,
    name: o.name,
    email: o.email,
    role: o.role,
    avatar: o.avatar ?? null,
    bio: o.bio ?? '',
    phone: o.phone ?? '',
    location: o.location ?? '',
    joinedAt: o.createdAt,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

async function getRoleStats(userId, role) {
  const uid = userId;

  if (role === 'student') {
    const enrollments = await Enrollment.find({ user: uid }).select('progress completed').lean();
    const enrolledCoursesCount = enrollments.length;
    const completedCoursesCount = enrollments.filter((e) => e.completed).length;
    const certificatesCount = await Certificate.countDocuments({ user: uid });
    let sum = 0;
    for (const e of enrollments) {
      sum += Number(e.progress) || 0;
    }
    const averageProgressPercent =
      enrolledCoursesCount > 0 ? Math.round(sum / enrolledCoursesCount) : 0;

    return {
      enrolledCoursesCount,
      certificatesCount,
      completedCoursesCount,
      averageProgressPercent,
    };
  }

  if (role === 'instructor') {
    const courses = await Course.find({ instructor: uid }).select('_id isPublished').lean();
    const createdCoursesCount = courses.length;
    const publishedCoursesCount = courses.filter((c) => c.isPublished).length;
    const courseIds = courses.map((c) => c._id);
    const totalStudentEnrollments =
      courseIds.length > 0
        ? await Enrollment.countDocuments({ course: { $in: courseIds } })
        : 0;

    return {
      createdCoursesCount,
      publishedCoursesCount,
      totalStudentEnrollments,
    };
  }

  if (role === 'admin') {
    const [totalUsers, totalCourses, totalEnrollments] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments(),
      Enrollment.countDocuments(),
    ]);
    return {
      totalUsers,
      totalCourses,
      totalEnrollments,
    };
  }

  return {};
}

exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const stats = await getRoleStats(user._id, user.role);

    res.status(200).json({
      user: serializeUser(user),
      stats,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

function validateProfilePayload(body) {
  const errors = [];
  const { name, email, avatar, bio, phone, location } = body;

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      errors.push('Name is required');
    } else if (name.trim().length > 120) {
      errors.push('Name must be at most 120 characters');
    }
  }

  if (email !== undefined) {
    if (typeof email !== 'string' || !email.trim()) {
      errors.push('Email is required');
    } else {
      const normalized = email.trim().toLowerCase();
      if (!EMAIL_RE.test(normalized)) {
        errors.push('Please provide a valid email');
      }
    }
  }

  if (avatar !== undefined && avatar !== null) {
    if (typeof avatar !== 'string') {
      errors.push('Avatar must be a string URL or empty');
    } else if (avatar.length > 2048) {
      errors.push('Avatar URL is too long');
    }
  }

  if (bio !== undefined && bio !== null) {
    if (typeof bio !== 'string') errors.push('Bio must be a string');
    else if (bio.length > 2000) errors.push('Bio must be at most 2000 characters');
  }

  if (phone !== undefined && phone !== null) {
    if (typeof phone !== 'string') errors.push('Phone must be a string');
    else if (phone.length > 40) errors.push('Phone must be at most 40 characters');
  }

  if (location !== undefined && location !== null) {
    if (typeof location !== 'string') errors.push('Location must be a string');
    else if (location.length > 120) errors.push('Location must be at most 120 characters');
  }

  return errors;
}

exports.updateUserProfile = async (req, res) => {
  try {
    const allowedKeys = ['name', 'email', 'avatar', 'bio', 'phone', 'location'];
    const hasField = allowedKeys.some((k) => req.body[k] !== undefined);
    if (!hasField) {
      return res.status(400).json({ error: 'No profile fields to update' });
    }

    const validationErrors = validateProfilePayload(req.body);
    if (validationErrors.length) {
      return res.status(400).json({ error: validationErrors[0], errors: validationErrors });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { name, email, avatar, bio, phone, location } = req.body;

    if (name !== undefined) user.name = name.trim();
    if (email !== undefined) {
      const nextEmail = email.trim().toLowerCase();
      if (nextEmail !== user.email) {
        const taken = await User.findOne({ email: nextEmail, _id: { $ne: user._id } });
        if (taken) {
          return res.status(400).json({ error: 'Email is already in use' });
        }
        user.email = nextEmail;
      }
    }

    if (avatar !== undefined) {
      const v = avatar === null || avatar === '' ? null : String(avatar).trim();
      user.avatar = v || null;
    }
    if (bio !== undefined) user.bio = typeof bio === 'string' ? bio : '';
    if (phone !== undefined) user.phone = typeof phone === 'string' ? phone.trim() : '';
    if (location !== undefined) user.location = typeof location === 'string' ? location.trim() : '';

    await user.save();

    const emailChanged = req.user.email !== user.email;
    let token;
    if (emailChanged) {
      token = jwt.sign(
        { id: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
      );
    }

    const stats = await getRoleStats(user._id, user.role);

    res.status(200).json({
      message: 'Profile updated successfully',
      user: serializeUser(user),
      stats,
      ...(token ? { token } : {}),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Email is already in use' });
    }
    res.status(500).json({ error: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const ok = await user.comparePassword(currentPassword);
    if (!ok) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.status(200).json({ users });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const validRoles = ['student', 'instructor', 'admin'];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({ error: 'Valid role required: student, instructor, or admin' });
    }
    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json({ message: 'Role updated', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
