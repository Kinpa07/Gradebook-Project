import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');

  // Clear existing data
  await prisma.absence.deleteMany();
  await prisma.grade.deleteMany();
  await prisma.parentLink.deleteMany();
  await prisma.teachingAssignment.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.class.deleteMany();
  await prisma.school.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding new data...');

  //  Create Admin
  await prisma.user.create({
    data: {
      email: 'admin@system.com',
      password: 'admin123',
      firstName: 'System',
      lastName: 'Admin',
      role: 'ADMIN',
    },
  });

  //  Create Principals
  const principal1 = await prisma.user.create({
    data: {
      email: faker.internet.email(),
      password: 'pass123',
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      role: 'PRINCIPAL',
    },
  });

  const principal2 = await prisma.user.create({
    data: {
      email: faker.internet.email(),
      password: 'pass123',
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      role: 'PRINCIPAL',
    },
  });

  //  Create Schools
  const school1 = await prisma.school.create({
    data: {
      name: 'Greenfield High School',
      address: faker.location.streetAddress(),
      principal: { connect: { id: principal1.id } },
    },
  });

  const school2 = await prisma.school.create({
    data: {
      name: 'Riverside Academy',
      address: faker.location.streetAddress(),
      principal: { connect: { id: principal2.id } },
    },
  });

  //  Link principals to their school
  await prisma.user.update({ where: { id: principal1.id }, data: { schoolId: school1.id } });
  await prisma.user.update({ where: { id: principal2.id }, data: { schoolId: school2.id } });

  //  Create Teachers 
  const teachers = [];
  for (let i = 0; i < 20; i++) {
    const school = i < 10 ? school1 : school2;
    const teacher = await prisma.user.create({
      data: {
        email: faker.internet.email(),
        password: 'teach123',
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        role: 'TEACHER',
        school: { connect: { id: school.id } },
      },
    });
    teachers.push(teacher);
  }

  //  Create Students 
  const students = [];
  for (let i = 0; i < 60; i++) {
    const school = i < 30 ? school1 : school2;
    const student = await prisma.user.create({
      data: {
        email: faker.internet.email(),
        password: 'stud123',
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        role: 'STUDENT',
        school: { connect: { id: school.id } },
      },
    });
    students.push(student);
  }

  //  Create Parents 
  const parents = [];
  for (let i = 0; i < students.length; i++) {
    const school = students[i].schoolId === school1.id ? school1 : school2;
    const parent = await prisma.user.create({
      data: {
        email: faker.internet.email(),
        password: 'parent123',
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        role: 'PARENT',
        school: { connect: { id: school.id } },
      },
    });
    parents.push(parent);
    await prisma.parentLink.create({
      data: { parentId: parent.id, studentId: students[i].id },
    });
  }

  // Create Classes 
  const classes = [];
  for (let i = 1; i <= 8; i++) {
    const school = i <= 4 ? school1 : school2;
    const classObj = await prisma.class.create({
      data: {
        name: `Class ${i}`,
        gradeLevel: 9 + (i % 4),
        academicYear: '2025-2026',
        school: { connect: { id: school.id } },
      },
    });
    classes.push(classObj);
  }

  // 8 Enroll Students
  for (let student of students) {
    const classObj = classes[Math.floor(Math.random() * classes.length)];
    await prisma.enrollment.create({
      data: { studentId: student.id, classId: classObj.id },
    });
  }

  //  Create Subjects 
  const subjectNames = ['Math', 'Science', 'History', 'Geography', 'Literature', 'Physics', 'Biology', 'Chemistry'];
  const subjects = [];
  for (let name of subjectNames) {
    const school = Math.random() > 0.5 ? school1 : school2;
    const subject = await prisma.subject.create({
      data: { name, school: { connect: { id: school.id } } },
    });
    subjects.push(subject);
  }

  //  Create Teaching Assignments
  for (let teacher of teachers) {
    await prisma.teachingAssignment.create({
      data: {
        teacherId: teacher.id,
        subjectId: subjects[Math.floor(Math.random() * subjects.length)].id,
        classId: classes[Math.floor(Math.random() * classes.length)].id,
      },
    });
  }

  //  Create Grades 
  for (let student of students) {
    for (let j = 0; j < 5; j++) {
      await prisma.grade.create({
        data: {
          studentId: student.id,
          subjectId: subjects[Math.floor(Math.random() * subjects.length)].id,
          teacherId: teachers[Math.floor(Math.random() * teachers.length)].id,
          value: Math.floor(Math.random() * 5) + 2, // 2–6
        },
      });
    }
  }

  // Create Absences 
  for (let student of students) {
    const absenceCount = Math.floor(Math.random() * 3) + 2;
    for (let j = 0; j < absenceCount; j++) {
      await prisma.absence.create({
        data: {
          studentId: student.id,
          subjectId: subjects[Math.floor(Math.random() * subjects.length)].id,
          teacherId: teachers[Math.floor(Math.random() * teachers.length)].id,
          type: Math.random() > 0.5 ? 'EXCUSED' : 'UNEXCUSED',
        },
      });
    }
  }

  console.log(' Database seeded');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
