const INSTRUCTOR_SHARE_PERCENT = 90;
const ADMIN_SHARE_PERCENT = 10;

function toAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n;
}

function splitRevenue(grossAmount) {
  const gross = toAmount(grossAmount);
  const instructorRevenue = Number(((gross * INSTRUCTOR_SHARE_PERCENT) / 100).toFixed(2));
  const adminRevenue = Number((gross - instructorRevenue).toFixed(2));
  return { grossRevenue: gross, instructorRevenue, adminRevenue };
}

module.exports = {
  INSTRUCTOR_SHARE_PERCENT,
  ADMIN_SHARE_PERCENT,
  splitRevenue,
};
