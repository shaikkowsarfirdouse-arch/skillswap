// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error(err); // keep this for debugging

  res.status(err.statusCode || 500).json({
    error: err.message || "Internal Server Error",
  });
};

export default errorHandler;