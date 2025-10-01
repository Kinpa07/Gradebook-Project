import { jest } from "@jest/globals";
import request from "supertest";

/**
 * 1️⃣ Mock auth
 */
await jest.unstable_mockModule("../src/middleware/auth.js", () => ({
  requireAuth: (req, _res, next) => {
    req.session = req.session || {};
    req.session.user = { id: 101, role: "TEACHER", schoolId: 1 };
    next();
  },
  requireRole: () => (_req, _res, next) => next(),
}));

/**
 * Mock Prisma client
 */
const prismaMock = {
  absence: {
    findMany: jest.fn().mockResolvedValue([
      {
        id: 1,
        studentId: 2,
        teacherId: 1,
        subjectId: 1,
        type: "EXCUSED",
      },
    ]),
    create: jest
      .fn()
      .mockImplementation(({ data }) => Promise.resolve({ id: 123, ...data })),
    delete: jest.fn().mockResolvedValue({}),
    groupBy: jest.fn().mockResolvedValue([
      { type: "EXCUSED", _count: { type: 5 } },
      { type: "UNEXCUSED", _count: { type: 2 } },
    ]),
  },
  subject: {
    findMany: jest.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]),
  },
};

await jest.unstable_mockModule("../src/prisma.js", () => ({
  prisma: prismaMock,
}));

/**
 * 3️⃣ Import app *after* mocks are set
 */
const { default: app } = await import("../src/app.js");

afterEach(() => {
  jest.clearAllMocks();
});

describe("📉 Absences API", () => {
  it("should list absences", async () => {
    const res = await request(app).get("/api/absences");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].type).toBe("EXCUSED");
    expect(prismaMock.absence.findMany).toHaveBeenCalled();
  });

  it("should create an absence", async () => {
    const payload = {
      studentId: 2,
      teacherId: 1,
      subjectId: 1,
      type: "UNEXCUSED",
    };

    const res = await request(app).post("/api/absences").send(payload);

    expect(res.status).toBe(201);
    expect(res.body.type).toBe("UNEXCUSED");
    expect(prismaMock.absence.create).toHaveBeenCalledWith({ data: payload });
  });

  it("should delete an absence", async () => {
    const res = await request(app).delete("/api/absences/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.absence.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });

  it("should return absence stats without school filter", async () => {
    const res = await request(app).get("/api/absences/stats");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]).toEqual({ type: "EXCUSED", count: 5 });
  });

  it("should return absence stats filtered by school", async () => {
    const res = await request(app).get("/api/absences/stats?schoolId=1");
    expect(res.status).toBe(200);
    expect(prismaMock.subject.findMany).toHaveBeenCalledWith({
      where: { schoolId: 1 },
      select: { id: true },
    });
    expect(prismaMock.absence.groupBy).toHaveBeenCalledTimes(2);
  });
});
