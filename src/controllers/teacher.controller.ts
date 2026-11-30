import { Request, Response } from "express";
import { Teacher } from "../models/Teacher";
import { AppError } from "../utils/AppError";
import { assertNonEmptyString } from "../utils/validators";

// Helper API (not in the assignment list) so teachers can be created for testing
export const createTeacher = async (req: Request, res: Response) => {
  const fullName = assertNonEmptyString(req.body.fullName, "fullName");
  const email = assertNonEmptyString(req.body.email, "email").toLowerCase();
  const specialization = assertNonEmptyString(req.body.specialization, "specialization");
  const experience = Number(req.body.experience);

  if (isNaN(experience) || experience < 0) {
    throw new AppError("experience must be a non-negative number", 400);
  }

  const teacher = await Teacher.create({ fullName, email, specialization, experience });
  res.status(201).json({ success: true, data: teacher });
};
