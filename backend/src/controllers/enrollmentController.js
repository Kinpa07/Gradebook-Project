import { prisma } from "../prisma.js";

export async function listEnrollments(req, res) {
  const items = await prisma.enrollment.findMany({
    include: { student: true, class: true },
  });
  res.json(items);
}

export async function createEnrollment(req, res) {
  const item = await prisma.enrollment.create({ data: req.body });
  res.status(201).json(item);
}

export async function deleteEnrollment(req, res) {
  const id = Number(req.params.id);
  await prisma.enrollment.delete({ where: { id } });
  res.json({ ok: true });
}
