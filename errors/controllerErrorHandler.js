
export const controllerHandleError = (error, res) => {
  console.error("ERROR:", error);

  // ✅ Mongoose validation error
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map((e) => e.message);

    return res.status(400).json({
      success: false,
      message: messages.join(", "),
    });
  }

  // ✅ Duplicate key error (MongoDB)
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];

    return res.status(400).json({
      success: false,
      message: `${field} already exists`,
    });
  }

  // ✅ Invalid JSON (body parser error)
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON format",
    });
  }

  // ✅ Cast error (invalid ObjectId)
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${error.path}`,
    });
  }

  // ✅ Controller-defined HTTP error
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message || "Request failed",
    });
  }

  // ✅ Default fallback
  return res.status(500).json({
    success: false,
    message: error.message || "Internal server error",
  });
};
