import { prisma } from "../prisma.js";

export async function listSubjects(req, res) {
  const items = await prisma.subject.findMany();
  res.json(items);
}

export async function createSubject(req, res) {
  const item = await prisma.subject.create({ data: req.body });
  res.status(201).json(item);
}

export async function updateSubject(req, res) {
  const id = Number(req.params.id);
  const item = await prisma.subject.update({ where: { id }, data: req.body });
  res.json(item);
}

export async function deleteSubject(req, res) {
  const id = Number(req.params.id);
  await prisma.subject.delete({ where: { id } });
  res.json({ ok: true });
}
