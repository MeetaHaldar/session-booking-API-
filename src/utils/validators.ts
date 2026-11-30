import mongoose from "mongoose";
import { AppError } from "./AppError";

export const assertValidId = (id: unknown, label = "id"): string => {
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
};

export const assertNonEmptyString = (value: unknown, label: string): string => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new AppError(`${label} is required`, 400);
  }
  return value.trim();
};

export const parseDate = (value: unknown, label: string): Date => {
  const date = new Date(value as string);
  if (value === undefined || value === null || isNaN(date.getTime())) {
    throw new AppError(`${label} must be a valid date`, 400);
  }
  return date;
};
