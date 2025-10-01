import { jest } from "@jest/globals";
import request from "supertest";

/**
 *  Mock Prisma client
 */
const prismaMock = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};

await jest.unstable_mockModule("../src/prisma.js", () => ({
  prisma: prismaMock,
}));

/**
 *  Mock validateEmail
 */
await jest.unstable_mockModule("../src/utils/validate.js", () => ({
  validateEmail: (email) => /.+@.+\..+/.test(email),
  validateGrade: () => true,
}));

/**
 * 3Mock session middleware to include touch/destroy/save
 */
await jest.unstable_mockModule("../src/config/session.js", () => ({
  sessionMiddleware: () => (req, _res, next) => {
    req.session = {
      user: null,
      touch: () => {},
      destroy: (cb) => cb && cb(),
      save: (cb) => cb && cb(),
    };
    next();
  },
}));

/**
 *  Import real app after mocks
 */
const { default: app } = await import("../src/app.js");

afterEach(() => {
  jest.clearAllMocks();
});

describe("🔐 Auth API", () => {
  describe("POST /api/auth/register", () => {
    it("should register a new user successfully", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        id: 10,
        email: "test@example.com",
        role: "STUDENT",
        schoolId: 1,
      });

      const res = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        password: "pass",
        firstName: "John",
        lastName: "Doe",
        role: "STUDENT",
        schoolId: 1,
      });

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: 10,
        role: "STUDENT",
        schoolId: 1,
      });
      expect(prismaMock.user.create).toHaveBeenCalled();
    });

    it("should reject if email already exists", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 5,
        email: "existing@example.com",
      });

      const res = await request(app).post("/api/auth/register").send({
        email: "existing@example.com",
        password: "pass",
        firstName: "John",
        lastName: "Doe",
        role: "STUDENT",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it("should reject invalid email", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const res = await request(app).post("/api/auth/register").send({
        email: "invalidemail",
        password: "pass",
        firstName: "John",
        lastName: "Doe",
        role: "STUDENT",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/invalid email/i);
    });

    it("should reject missing fields", async () => {
      const res = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/missing fields/i);
    });
  });

  describe("POST /api/auth/login", () => {
    it("should login successfully", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 10,
        email: "test@example.com",
        password: "pass",
        role: "STUDENT",
        schoolId: 1,
      });

      const res = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
        password: "pass",
      });

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: 10,
        role: "STUDENT",
        schoolId: 1,
      });
    });

    it("should reject invalid credentials", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const res = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
        password: "wrong",
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid credentials/i);
    });
  });

  describe("GET /api/auth/me", () => {
    it("should return current user from session", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 10,
        email: "test@example.com",
        password: "pass",
        role: "STUDENT",
        schoolId: 1,
      });

      const agent = request.agent(app);
      await agent.post("/api/auth/login").send({
        email: "test@example.com",
        password: "pass",
      });

      const res = await agent.get("/api/auth/me");
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("user");
    });
  });

  describe("POST /api/auth/logout", () => {
    it("should logout and clear session", async () => {
      const agent = request.agent(app);
      await agent.post("/api/auth/login").send({
        email: "test@example.com",
        password: "pass",
      });

      const res = await agent.post("/api/auth/logout");
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/logged out/i);
    });
  });
});

/**
 * Cleanup
 */
afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
});
