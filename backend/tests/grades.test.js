import { jest } from "@jest/globals";
import request from "supertest";

/**
 * 1) Mock the auth middleware so every request is authenticated and authorized.
 *    - requireAuth: injects a fake session user
 *    - requireRole: always allows
 */
await jest.unstable_mockModule("../src/middleware/auth.js", () => ({
  requireAuth: (req, _res, next) => {
    req.session = req.session || {};
    req.session.user = { id: 999, role: "TEACHER", schoolId: 1 };
    next();
  },
  requireRole: () => (_req, _res, next) => next(),
}));

/**
 * 2) Mock Prisma so we never hit the real DB.
 */
const prismaMock = {
  grade: {
    findMany: jest.fn().mockResolvedValue([
      { id: 1, studentId: 2, subjectId: 1, teacherId: 1, value: 5 },
    ]),
    create: jest.fn().mockImplementation(({ data }) =>
      Promise.resolve({ id: 42, ...data })
    ),
    update: jest.fn().mockImplementation(({ where, data }) =>
      Promise.resolve({ id: where.id, ...data })
    ),
    delete: jest.fn().mockResolvedValue({}),
    groupBy: jest.fn().mockResolvedValue([
      { subjectId: 1, _avg: { value: 4.5 } },
    ]),
  },
  subject: {
    findUnique: jest.fn().mockResolvedValue({
      id: 1,
      name: "Math",
      schoolId: 1,
    }),
  },
};

await jest.unstable_mockModule("../src/prisma.js", () => ({
  prisma: prismaMock,
}));

/**
 * 3) Import the real app AFTER mocks are set up.
 */
const { default: app } = await import("../src/app.js");

afterEach(() => {
  jest.clearAllMocks();
});

describe("📚 Grades API", () => {
  it("should list grades", async () => {
    const res = await request(app).get("/api/grades");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].value).toBe(5);
    expect(prismaMock.grade.findMany).toHaveBeenCalled();
  });

  it("should create a grade", async () => {
    const payload = { studentId: 2, teacherId: 1, subjectId: 1, value: 4 };
    const res = await request(app).post("/api/grades").send(payload);

    expect(res.status).toBe(201);
    expect(res.body.value).toBe(4);
    expect(prismaMock.grade.create).toHaveBeenCalledWith({
      data: { ...payload, value: 4 }, // controller casts Number(value)
    });
  });

  it("should reject invalid grade (outside 2..6)", async () => {
    const res = await request(app)
      .post("/api/grades")
      .send({ studentId: 2, teacherId: 1, subjectId: 1, value: 10 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/2\.\.6/);
    expect(prismaMock.grade.create).not.toHaveBeenCalled();
  });

  it("should update a grade", async () => {
    const res = await request(app).put("/api/grades/1").send({ value: 6 });

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(1);
    expect(res.body.value).toBe(6);
    expect(prismaMock.grade.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { value: 6 }, // controller casts Number(value)
    });
  });

  it("should delete a grade", async () => {
    const res = await request(app).delete("/api/grades/1");

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.grade.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it("should return grade stats (avg per subject)", async () => {
    const res = await request(app).get("/api/grades/stats");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { subjectId: 1, subjectName: "Math", avg: 4.5 },
    ]);
    expect(prismaMock.grade.groupBy).toHaveBeenCalledWith({
      by: ["subjectId"],
      _avg: { value: true },
    });
    expect(prismaMock.subject.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});