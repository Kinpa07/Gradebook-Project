import { prisma } from "../prisma.js";

export async function listAbsences(req, res) {
  const { studentId } = req.query;
  const where = studentId ? { studentId: Number(studentId) } : {};
  const items = await prisma.absence.findMany({
    where,
    include: { student: true, subject: true, teacher: true },
  });
  res.json(items);
}

export async function createAbsence(req, res) {
  const item = await prisma.absence.create({ data: req.body });
  res.status(201).json(item);
}

export async function deleteAbsence(req, res) {
  const id = Number(req.params.id);
  await prisma.absence.delete({ where: { id } });
  res.json({ ok: true });
}

// Count by type
export async function absenceStats(req, res) {
  const { schoolId } = req.query;
  const items = await prisma.absence.groupBy({
    by: ["type"],
    _count: { type: true },
  });
  if (!schoolId)
    return res.json(items.map((i) => ({ type: i.type, count: i._count.type })));
  // Filtering by school
  const subjects = await prisma.subject.findMany({
    where: { schoolId: Number(schoolId) },
    select: { id: true },
  });
  const subjectIds = subjects.map((s) => s.id);
  const filtered = await prisma.absence.groupBy({
    by: ["type"],
    where: { subjectId: { in: subjectIds } },
    _count: { type: true },
  });
  res.json(filtered.map((i) => ({ type: i.type, count: i._count.type })));
}
