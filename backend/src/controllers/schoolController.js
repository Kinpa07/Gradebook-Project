import { prisma } from "../prisma.js";

export async function listSchools(req, res) {
  const schools = await prisma.school.findMany();
  res.json(schools);
}

export async function createSchool(req, res) {
  const school = await prisma.school.create({ data: req.body });
  res.status(201).json(school);
}

export async function updateSchool(req, res) {
  const id = Number(req.params.id);
  const school = await prisma.school.update({ where: { id }, data: req.body });
  res.json(school);
}

export async function deleteSchool(req, res) {
  const id = Number(req.params.id);
  await prisma.school.delete({ where: { id } });
  res.json({ ok: true });
}
