import { prisma } from "../prisma.js";

// Admin only: list, create, update, delete users
export async function listUsers(req, res) {
  const users = await prisma.user.findMany();
  res.json(users);
}

export async function getUser(req, res) {
  const id = Number(req.params.id);
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return res.status(404).json({ error: "Not found" });
  res.json(user);
}

export async function createUser(req, res) {
  const data = req.body;
  const user = await prisma.user.create({ data });
  res.status(201).json(user);
}

export async function updateUser(req, res) {
  const id = Number(req.params.id);
  const data = req.body;
  const user = await prisma.user.update({ where: { id }, data });
  res.json(user);
}

export async function deleteUser(req, res) {
  const id = Number(req.params.id);
  await prisma.user.delete({ where: { id } });
  res.json({ ok: true });
}
