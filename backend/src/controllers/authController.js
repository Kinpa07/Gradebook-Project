import { prisma } from "../prisma.js";
import { validateEmail } from "../utils/validate.js";

export async function register(req, res) {
  try {
    const { email, password, firstName, lastName, role, schoolId } = req.body;
    if (!email || !password || !firstName || !lastName || !role)
      return res.status(400).json({ error: "Missing fields" });
    if (!validateEmail(email))
      return res.status(400).json({ error: "Invalid email" });

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists)
      return res.status(400).json({ error: "Email already registered" });

    const user = await prisma.user.create({
      data: {
        email,
        password,
        firstName,
        lastName,
        role,
        schoolId: schoolId ?? null,
      },
    });

    // Store info in session
    req.session.user = {
      id: user.id,
      role: user.role,
      schoolId: user.schoolId,
      firstName: user.firstName,
    };
    return res.json({ message: "Registered", user: req.session.user });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.password !== password)
      return res.status(401).json({ error: "Invalid credentials" });

    req.session.user = {
      id: user.id,
      role: user.role,
      schoolId: user.schoolId,
      firstName: user.firstName,
    };
    return res.json({ message: "Logged in", user: req.session.user });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
}

export async function me(req, res) {
  return res.json({ user: req.session.user || null });
}

export async function logout(req, res) {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
}
