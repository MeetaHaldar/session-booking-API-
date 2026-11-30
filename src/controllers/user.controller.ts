import { Request, Response } from "express";
import mongoose from "mongoose";
import { Session, SessionStatus } from "../models/Session";
import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { assertNonEmptyString, assertValidId } from "../utils/validators";

// API 1 - POST /users
export const createUser = async (req: Request, res: Response) => {
  const fullName = assertNonEmptyString(req.body.fullName, "fullName");
  const email = assertNonEmptyString(req.body.email, "email").toLowerCase();
  const phone = assertNonEmptyString(req.body.phone, "phone");

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new AppError("email is not valid", 400);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("User with this email already exists", 409);
  }

  const user = await User.create({ fullName, email, phone });
  res.status(201).json({ success: true, data: user });
};

// API 6 - GET /users/:id/sessions
export const getUserSessions = async (req: Request, res: Response) => {
  const userId = assertValidId(req.params.id, "user id");

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Shared stages used by both lists: join teacher details and shape the output
  const withTeacher = [
    {
      $lookup: {
        from: "teachers",
        localField: "teacherId",
        foreignField: "_id",
        as: "teacher",
      },
    },
    { $unwind: { path: "$teacher", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        startTime: 1,
        endTime: 1,
        status: 1,
        completedAt: 1,
        teacher: {
          _id: "$teacher._id",
          fullName: "$teacher.fullName",
          specialization: "$teacher.specialization",
        },
      },
    },
  ];

  const result = await Session.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $facet: {
        upcomingSessions: [
          { $match: { status: SessionStatus.BOOKED } },
          { $sort: { startTime: 1 } },
          ...withTeacher,
        ],
        completedSessions: [
          { $match: { status: SessionStatus.COMPLETED } },
          { $sort: { completedAt: -1 } },
          ...withTeacher,
        ],
      },
    },
  ]);

  res.status(200).json({ success: true, data: result[0] });
};
