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
  school: {
    findMany: jest.fn().mockResolvedValue([
      { id: 1, name: "Springfield High", address: "Main Street" },
      { id: 2, name: "Shelbyville Elementary", address: "Elm Street" },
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

describe("Schools API", () => {
  it("should list all schools", async () => {
    const res = await request(app).get("/api/schools");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
    expect(prismaMock.school.findMany).toHaveBeenCalled();
  });

  it("should create a new school", async () => {
    const payload = { name: "New Academy", address: "Oak Street" };
    const res = await request(app).post("/api/schools").send(payload);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("New Academy");
    expect(prismaMock.school.create).toHaveBeenCalledWith({ data: payload });
  });

  it("should update a school", async () => {
    const updatedData = { name: "Updated High", address: "Pine Street" };
    const res = await request(app).put("/api/schools/1").send(updatedData);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Updated High");
    expect(prismaMock.school.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: updatedData,
    });
  });

  it("should delete a school", async () => {
    const res = await request(app).delete("/api/schools/1");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(prismaMock.school.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});

afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
