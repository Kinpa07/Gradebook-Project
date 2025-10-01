import { prisma } from "../prisma.js";

export async function listParentLinks(req, res) {
  const items = await prisma.parentLink.findMany({
    include: { parent: true, student: true },
  });
  res.json(items);
}

export async function createParentLink(req, res) {
  const item = await prisma.parentLink.create({ data: req.body });
  res.status(201).json(item);
}

export async function deleteParentLink(req, res) {
  const id = Number(req.params.id);
  await prisma.parentLink.delete({ where: { id } });
  res.json({ ok: true });
}
