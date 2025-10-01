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
  subject: {
    findMany: jest.fn().mockResolvedValue([
      { id: 1, name: "Mathematics", schoolId: 1 },
      { id: 2, name: "Physics", schoolId: 1 },
    ]),
    create: jest
      .fn()
      .mockImplementation(({ data }) => Promise.resolve({ id: 3, ...data })),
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

describe("Subjects API", () => {
  it("should list all subjects", async () => {
    const res = await request(app).get("/api/subjects");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].name).toBe("Mathematics");
    expect(prismaMock.subject.findMany).toHaveBeenCalled();
  });

  it("should create a new subject", async () => {
    const payload = { name: "Chemistry", schoolId: 1 };
    const res = await request(app).post("/api/subjects").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(3);
    expect(prismaMock.subject.create).toHaveBeenCalledWith({ data: payload });
  });

  it("should update a subject", async () => {
    const payload = { name: "Advanced Math" };
    const res = await request(app).put("/api/subjects/1").send(payload);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Advanced Math");
    expect(prismaMock.subject.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: payload,
    });
  });

  it("should delete a subject", async () => {
    const res = await request(app).delete("/api/subjects/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.subject.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});

afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
