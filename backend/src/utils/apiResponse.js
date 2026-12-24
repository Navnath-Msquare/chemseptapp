export const ApiResponse = {
  success: (res, message = 'Success', data = {}, pagination = null, statusCode = 200) => {
    const response = {
      success: true,
      message,
      data,
    };
    if (pagination) {
      response.pagination = pagination;
    }
    return res.status(statusCode).json(response);
  },

  error: (res, message = 'Internal Server Error', errors = [], statusCode = 500) => {
    return res.status(statusCode).json({
      success: false,
      message,
      errors: Array.isArray(errors) ? errors : [errors],
    });
  },
};

