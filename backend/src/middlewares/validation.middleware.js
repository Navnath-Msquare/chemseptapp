import { ApiResponse } from '../utils/apiResponse.js';

export const validateBody = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const errorDetails = error.details.map((d) => d.message.replace(/['"]/g, ''));
      return ApiResponse.error(res, 'Validation error', errorDetails, 400);
    }
    req.validatedBody = value;
    next();
  };
};

