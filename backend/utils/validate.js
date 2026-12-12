// utils/validate.js
export const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (err) {
    const firstIssue = err.issues?.[0] || err.errors?.[0];
    const message = firstIssue?.message || err.message || 'Invalid request body';
    return res.status(400).json({
      error: message,
      details: err.issues || err.errors || [],
    });
  }
};
