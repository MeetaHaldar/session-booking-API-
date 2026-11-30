import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err?.code === 11000) {
    // Mongo duplicate key (unique email)
    statusCode = 409;
    message = "Duplicate value: resource already exists";
  } else if (err?.name === "ValidationError") {
    statusCode = 400;
    message = err.message;
  } else if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
  } else {
    console.error(err);
  }

  res.status(statusCode).json({ success: false, message });
};
