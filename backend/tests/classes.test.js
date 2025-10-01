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
  class: {
    findMany: jest.fn().mockResolvedValue([
      {
        id: 1,
        name: "10A",
        gradeLevel: 10,
        academicYear: "2025",
        schoolId: 1,
        school: { id: 1, name: "Springfield High" },
      },
    ]),
    create: jest
      .fn()
      .mockImplementation(({ data }) => Promise.resolve({ id: 2, ...data })),
    update: jest
      .fn()
      .mockImplementation(({ where, data }) =>
        Promise.resolve({ id: where.id, ...data })
      ),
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

describe("Classes API", () => {
  it("should list all classes", async () => {
    const res = await request(app).get("/api/classes");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].name).toBe("10A");
    expect(prismaMock.class.findMany).toHaveBeenCalled();
  });

  it("should create a new class", async () => {
    const payload = {
      name: "11B",
      gradeLevel: 11,
      academicYear: "2025",
      schoolId: 1,
    };

    const res = await request(app).post("/api/classes").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("11B");
    expect(prismaMock.class.create).toHaveBeenCalledWith({ data: payload });
  });

  it("should update a class", async () => {
    const updatedData = { name: "11C", gradeLevel: 11 };
    const res = await request(app).put("/api/classes/1").send(updatedData);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("11C");
    expect(prismaMock.class.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: updatedData,
    });
  });

  it("should delete a class", async () => {
    const res = await request(app).delete("/api/classes/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.class.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});

afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
