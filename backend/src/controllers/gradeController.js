import { prisma } from "../prisma.js";
import { validateGrade } from "../utils/validate.js";

export async function listGrades(req, res) {
  const { studentId } = req.query;
  const where = studentId ? { studentId: Number(studentId) } : {};
  const items = await prisma.grade.findMany({
    where,
    include: { student: true, subject: true, teacher: true },
  });
  res.json(items);
}

export async function createGrade(req, res) {
  const data = req.body;
  if (!validateGrade(data.value))
    return res.status(400).json({ error: "Grade must be integer 2..6" });
  const item = await prisma.grade.create({
    data: { ...data, value: Number(data.value) },
  });
  res.status(201).json(item);
}

export async function updateGrade(req, res) {
  const id = Number(req.params.id);
  const data = req.body;
  if (data.value !== undefined && !validateGrade(data.value))
    return res.status(400).json({ error: "Grade must be 2..6" });
  const item = await prisma.grade.update({
    where: { id },
    data: data.value ? { ...data, value: Number(data.value) } : data,
  });
  res.json(item);
}

export async function deleteGrade(req, res) {
  const id = Number(req.params.id);
  await prisma.grade.delete({ where: { id } });
  res.json({ ok: true });
}

// Simple stats: average grade per subject (optionally by school)
export async function gradeStats(req, res) {
  const { schoolId } = req.query;
  const items = await prisma.grade.groupBy({
    by: ["subjectId"],
    _avg: { value: true },
  });
  const withNames = await Promise.all(
    items.map(async (g) => {
      const subject = await prisma.subject.findUnique({
        where: { id: g.subjectId },
      });
      if (schoolId && subject.schoolId !== Number(schoolId)) return null;
      return {
        subjectId: g.subjectId,
        subjectName: subject?.name,
        avg: Number(g._avg.value?.toFixed(2)),
      };
    })
  );
  res.json(withNames.filter(Boolean));
}
