import { prisma } from "../prisma.js";

export async function listAssignments(req, res) {
  const items = await prisma.teachingAssignment.findMany({
    include: { teacher: true, class: true, subject: true },
  });
  res.json(items);
}

export async function createAssignment(req, res) {
  const item = await prisma.teachingAssignment.create({ data: req.body });
  res.status(201).json(item);
}

export async function deleteAssignment(req, res) {
  const id = Number(req.params.id);
  await prisma.teachingAssignment.delete({ where: { id } });
  res.json({ ok: true });
}
