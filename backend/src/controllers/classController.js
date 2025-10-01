import { prisma } from "../prisma.js";

export async function listClasses(req, res) {
  const classes = await prisma.class.findMany({ include: { school: true } });
  res.json(classes);
}

export async function createClass(req, res) {
  const cls = await prisma.class.create({ data: req.body });
  res.status(201).json(cls);
}

export async function updateClass(req, res) {
  const id = Number(req.params.id);
  const cls = await prisma.class.update({ where: { id }, data: req.body });
  res.json(cls);
}

export async function deleteClass(req, res) {
  const id = Number(req.params.id);
  await prisma.class.delete({ where: { id } });
  res.json({ ok: true });
}
