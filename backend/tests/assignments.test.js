import { jest } from "@jest/globals";
import request from "supertest";

/**
 *  Mock auth & role middleware
 */
await jest.unstable_mockModule("../src/middleware/auth.js", () => ({
  requireAuth: (req, _res, next) => {
    req.session = {
      user: { id: 1, role: "ADMIN" },
      cookie: { secure: false }, 
      touch: () => {},
      destroy: (cb) => cb && cb(),
      save: (cb) => cb && cb(),
    };
    next();
  },
  requireRole: () => (_req, _res, next) => next(),
}));

/**
 *  Mock Prisma client
 */
const prismaMock = {
  teachingAssignment: {
    findMany: jest.fn().mockResolvedValue([
      {
        id: 1,
        teacherId: 1,
        classId: 2,
        subjectId: 3,
        teacher: { id: 1, firstName: "John", lastName: "Doe" },
        class: { id: 2, name: "10A" },
        subject: { id: 3, name: "Math" },
      },
    ]),
    create: jest.fn().mockImplementation(({ data }) =>
      Promise.resolve({ id: 100, ...data })
    ),
    delete: jest.fn().mockResolvedValue({}),
  },
};

await jest.unstable_mockModule("../src/prisma.js", () => ({
  prisma: prismaMock,
}));

/**
 *  Import app AFTER mocks
 */
const { default: app } = await import("../src/app.js");

afterEach(() => {
  jest.clearAllMocks();
});

describe(" Assignments API", () => {
  it("should list all teaching assignments", async () => {
    const res = await request(app).get("/api/assignments");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].subject.name).toBe("Math");
    expect(prismaMock.teachingAssignment.findMany).toHaveBeenCalled();
  });

  it("should create a new assignment", async () => {
    const payload = {
      teacherId: 1,
      classId: 2,
      subjectId: 3,
    };

    const res = await request(app).post("/api/assignments").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(100);
    expect(prismaMock.teachingAssignment.create).toHaveBeenCalledWith({
      data: payload,
    });
  });

  it("should delete an assignment", async () => {
    const res = await request(app).delete("/api/assignments/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.teachingAssignment.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});

/**
 *  Cleanup to prevent open handle warnings
 */
afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
