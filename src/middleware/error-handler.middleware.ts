import mongoose from 'mongoose';
import type { ErrorRequestHandler } from 'express';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  void _next;

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      success: false,
      message: 'Erro de validação',
      errors: Object.values(err.errors).map(
        (validationError) => validationError.message
      ),
    } satisfies ApiResponse);
    return;
  }

  req.log.error({ err }, 'Unhandled error');
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  } satisfies ApiResponse);
};
