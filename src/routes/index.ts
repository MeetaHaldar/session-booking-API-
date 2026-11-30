import { Router } from "express";
import { createSession, getAvailableSessions, bookSession, completeSession } from "../controllers/session.controller";
import { createTeacher } from "../controllers/teacher.controller";
import { createUser, getUserSessions } from "../controllers/user.controller";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.post("/users", asyncHandler(createUser));
router.get("/users/:id/sessions", asyncHandler(getUserSessions));

router.post("/teachers", asyncHandler(createTeacher));

router.post("/sessions", asyncHandler(createSession));
// must be declared before any "/sessions/:id" GET route
router.get("/sessions/available", asyncHandler(getAvailableSessions));
router.post("/sessions/:id/book", asyncHandler(bookSession));
router.patch("/sessions/:id/complete", asyncHandler(completeSession));

export default router;
