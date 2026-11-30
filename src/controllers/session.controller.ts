import { Request, Response } from "express";
import { Session, SessionStatus } from "../models/Session";
import { Teacher } from "../models/Teacher";
import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { assertValidId, parseDate } from "../utils/validators";

// API 2 - POST /sessions
export const createSession = async (req: Request, res: Response) => {
  const teacherId = assertValidId(req.body.teacherId, "teacherId");
  const startTime = parseDate(req.body.startTime, "startTime");
  const endTime = parseDate(req.body.endTime, "endTime");

  if (endTime <= startTime) {
    throw new AppError("endTime must be greater than startTime", 400);
  }

  const teacher = await Teacher.findById(teacherId);
  if (!teacher) {
    throw new AppError("Teacher not found", 404);
  }

  const session = await Session.create({
    teacherId,
    startTime,
    endTime,
    status: SessionStatus.AVAILABLE,
  });

  res.status(201).json({ success: true, data: session });
};

// API 3 - GET /sessions/available?dateTimestamp=1735689600000
export const getAvailableSessions = async (req: Request, res: Response) => {
  const timestamp = Number(req.query.dateTimestamp);
  if (!req.query.dateTimestamp || isNaN(timestamp)) {
    throw new AppError("dateTimestamp query param is required and must be a number (ms)", 400);
  }

  const date = new Date(timestamp);
  if (isNaN(date.getTime())) {
    throw new AppError("dateTimestamp is not a valid date", 400);
  }

  // Whole day in UTC: 00:00:00.000 to 23:59:59.999
  const dayStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const sessions = await Session.aggregate([
    {
      $match: {
        status: SessionStatus.AVAILABLE,
        startTime: { $gte: dayStart, $lt: dayEnd },
      },
    },
    { $sort: { startTime: 1 } },
    {
      $lookup: {
        from: "teachers",
        localField: "teacherId",
        foreignField: "_id",
        as: "teacher",
      },
    },
    { $unwind: "$teacher" },
    {
      $project: {
        _id: 1,
        startTime: 1,
        endTime: 1,
        status: 1,
        teacher: {
          _id: "$teacher._id",
          fullName: "$teacher.fullName",
          specialization: "$teacher.specialization",
          experience: "$teacher.experience",
        },
      },
    },
  ]);

  res.status(200).json({ success: true, count: sessions.length, data: sessions });
};

// API 4 - POST /sessions/:id/book   body: { userId }
export const bookSession = async (req: Request, res: Response) => {
  const sessionId = assertValidId(req.params.id, "session id");
  const userId = assertValidId(req.body.userId, "userId");

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  if (session.status !== SessionStatus.AVAILABLE) {
    throw new AppError("Session is not available for booking", 409);
  }

  // Filter on status again so two users booking at the same time can't both succeed
  const booked = await Session.findOneAndUpdate(
    { _id: sessionId, status: SessionStatus.AVAILABLE },
    { status: SessionStatus.BOOKED, userId },
    { new: true }
  );
  if (!booked) {
    throw new AppError("Session is already booked", 409);
  }

  res.status(200).json({ success: true, data: booked });
};

// API 5 - PATCH /sessions/:id/complete
export const completeSession = async (req: Request, res: Response) => {
  const sessionId = assertValidId(req.params.id, "session id");

  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  if (session.status !== SessionStatus.BOOKED) {
    throw new AppError("Only BOOKED sessions can be marked as completed", 409);
  }

  const completed = await Session.findOneAndUpdate(
    { _id: sessionId, status: SessionStatus.BOOKED },
    { status: SessionStatus.COMPLETED, completedAt: new Date() },
    { new: true }
  );
  if (!completed) {
    throw new AppError("Session is no longer in BOOKED state", 409);
  }

  res.status(200).json({ success: true, data: completed });
};
