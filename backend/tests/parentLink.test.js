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
  parentLink: {
    findMany: jest.fn().mockResolvedValue([
      {
        id: 1,
        parentId: 10,
        studentId: 20,
        parent: { id: 10, firstName: "Marge", lastName: "Simpson" },
        student: { id: 20, firstName: "Bart", lastName: "Simpson" },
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

describe("Parent Links API", () => {
  it("should list all parent links", async () => {
    const res = await request(app).get("/api/parent-links");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].parent.firstName).toBe("Marge");
    expect(prismaMock.parentLink.findMany).toHaveBeenCalled();
  });

  it("should create a new parent link", async () => {
    const payload = {
      parentId: 10,
      studentId: 20,
    };
    const res = await request(app).post("/api/parent-links").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(2);
    expect(prismaMock.parentLink.create).toHaveBeenCalledWith({
      data: payload,
    });
  });

  it("should delete a parent link", async () => {
    const res = await request(app).delete("/api/parent-links/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.parentLink.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});

afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
