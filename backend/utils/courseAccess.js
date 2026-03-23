/**
 * Whether the user may manage a course (edit content, see drafts, full lesson URLs).
 * Admins may manage any course; instructors only their own.
 */
function canManageCourse(course, user) {
  if (!course || !user) return false;
  if (user.role === 'admin') return true;
  const instructorId = course.instructor?._id ?? course.instructor;
  if (user.role === 'instructor' && instructorId != null && String(instructorId) === String(user.id)) {
    return true;
  }
  return false;
}

module.exports = { canManageCourse };
