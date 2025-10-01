import { jest } from "@jest/globals";
import request from "supertest";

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

const prismaMock = {
  enrollment: {
    findMany: jest.fn().mockResolvedValue([
      {
        id: 1,
        studentId: 2,
        classId: 3,
        student: { id: 2, firstName: "Lisa", lastName: "Simpson" },
        class: { id: 3, name: "10A" },
      },
    ]),
    create: jest
      .fn()
      .mockImplementation(({ data }) => Promise.resolve({ id: 2, ...data })),
    delete: jest.fn().mockResolvedValue({}),
  },
};

await jest.unstable_mockModule("../src/prisma.js", () => ({
  prisma: prismaMock,
}));

const { default: app } = await import("../src/app.js");

afterEach(() => {
  jest.clearAllMocks();
});

describe("Enrollments API", () => {
  it("should list all enrollments", async () => {
    const res = await request(app).get("/api/enrollments");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].student.firstName).toBe("Lisa");
    expect(prismaMock.enrollment.findMany).toHaveBeenCalled();
  });

  it("should create a new enrollment", async () => {
    const payload = {
      studentId: 5,
      classId: 2,
    };
    const res = await request(app).post("/api/enrollments").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(2);
    expect(prismaMock.enrollment.create).toHaveBeenCalledWith({
      data: payload,
    });
  });

  it("should delete an enrollment", async () => {
    const res = await request(app).delete("/api/enrollments/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.enrollment.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});

afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
