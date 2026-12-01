const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');

async function seed() {
  try {
    await connectDB();

    await Enrollment.deleteMany({});
    await Course.deleteMany({});
    await User.deleteMany({});

    const admin = await User.create({
      name: 'Elena Vance',
      email: 'admin@learnhub.com',
      password: 'Password123!',
      role: 'admin',
      bio: 'Platform Administrator overseeing LearnHub quality, instructors, and learner analytics.',
    });

    const instructor1 = await User.create({
      name: 'Marcus Chen',
      email: 'instructor@learnhub.com',
      password: 'Password123!',
      role: 'instructor',
      bio: 'Principal Full-Stack Engineer and Educator with 10+ years building production MERN applications.',
    });

    const instructor2 = await User.create({
      name: 'Sophia Patel',
      email: 'sophia@learnhub.com',
      password: 'Password123!',
      role: 'instructor',
      bio: 'Lead Product Designer & Data Visualization Specialist.',
    });

    const student1 = await User.create({
      name: 'Alex Rivera',
      email: 'student@learnhub.com',
      password: 'Password123!',
      role: 'student',
      bio: 'Aspiring software engineer mastering full-stack web development.',
    });

    const student2 = await User.create({
      name: 'Jordan Kim',
      email: 'jordan@learnhub.com',
      password: 'Password123!',
      role: 'student',
      bio: 'UI designer transitioning into frontend engineering.',
    });

    const courses = await Course.create([
      {
        title: 'Full-Stack MERN Engineering Bootcamp',
        description:
          'Master MongoDB, Express, React, and Node.js by architecting production-grade REST APIs, JWT authentication, role-based access control, and responsive single-page applications.',
        category: 'Web Development',
        level: 'Intermediate',
        price: 79,
        thumbnail:
          'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
        instructor: instructor1._id,
        isPublished: true,
        lessons: [
          {
            title: 'Architecture & Project Separation',
            description: 'Structuring separated client and server workspaces for scalable MERN apps.',
            content:
              'In a clean MERN architecture, the Express backend exposes RESTful JSON endpoints while the React frontend handles routing, state, and presentation via Axios.',
            contentType: 'article',
            durationMinutes: 15,
            order: 1,
          },
          {
            title: 'MongoDB & Mongoose Schema Design',
            description: 'Designing normalized User, Course, and Enrollment models with indexes.',
            content:
              'Learn how to model references vs. embedded subdocuments, apply compound unique indexes for enrollments, and hash passwords with bcrypt pre-save hooks.',
            contentType: 'video',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            durationMinutes: 25,
            order: 2,
          },
          {
            title: 'JWT Authentication & Role Authorization',
            description: 'Securing routes with Bearer tokens and role-based middleware guards.',
            content:
              'Implement protect and authorize middleware to enforce Student, Instructor, and Admin permissions across every API endpoint.',
            contentType: 'article',
            durationMinutes: 20,
            order: 3,
          },
          {
            title: 'React Router Protected Routes & Axios Interceptors',
            description: 'Persisting sessions and handling 401 responses gracefully in React.',
            content:
              'Configure an Axios instance that attaches JWT headers automatically and build ProtectedRoute components that redirect unauthorized users cleanly.',
            contentType: 'article',
            durationMinutes: 22,
            order: 4,
          },
        ],
      },
      {
        title: 'Modern Accessible UI & Design Systems',
        description:
          'Design crisp, WCAG-compliant interfaces using modern CSS Grid, Container Queries, native dialogs, and fluid typography scales.',
        category: 'UI/UX Design',
        level: 'Beginner',
        price: 49,
        thumbnail:
          'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=900&q=80',
        instructor: instructor2._id,
        isPublished: true,
        lessons: [
          {
            title: 'Semantic Landmarks & Heading Hierarchy',
            description: 'Building navigable documents with header, nav, main, and footer.',
            content:
              'Screen readers and keyboard users rely on semantic landmarks and a logical single-h1 heading outline to navigate efficiently.',
            contentType: 'article',
            durationMinutes: 14,
            order: 1,
          },
          {
            title: 'Accessible Forms & Constraint Validation',
            description: 'Crafting labels, autocomplete attributes, and non-intrusive error states.',
            content:
              'Use :user-invalid, aria-describedby, and explicit label associations to make login and registration effortless.',
            contentType: 'article',
            durationMinutes: 18,
            order: 2,
          },
          {
            title: 'Responsive Layouts with Container Queries',
            description: 'Component-driven responsiveness that adapts to parent containers.',
            content:
              'Move beyond viewport-only breakpoints by pairing CSS Grid auto-fit tracks with container queries and clamp() typography.',
            contentType: 'article',
            durationMinutes: 20,
            order: 3,
          },
        ],
      },
      {
        title: 'Practical Data Science with Python & Pandas',
        description:
          'Analyze real-world datasets, clean messy CSVs, build reproducible pipelines, and communicate insights with clear statistical visualizations.',
        category: 'Data Science',
        level: 'Beginner',
        price: 59,
        thumbnail:
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
        instructor: instructor2._id,
        isPublished: true,
        lessons: [
          {
            title: 'Exploratory Data Analysis Fundamentals',
            description: 'Inspecting distributions, missing values, and outliers.',
            content:
              'Start every data science project by profiling column types, summary statistics, and missingness patterns before modeling.',
            contentType: 'article',
            durationMinutes: 16,
            order: 1,
          },
          {
            title: 'Data Cleaning & Feature Engineering',
            description: 'Transforming raw logs into clean analytical tables.',
            content:
              'Apply vectorized Pandas operations, datetime parsing, and categorical encodings cleanly.',
            contentType: 'article',
            durationMinutes: 24,
            order: 2,
          },
        ],
      },
      {
        title: 'Cloud Deployment, Docker & CI/CD Pipelines',
        description:
          'Containerize Node.js and React applications, automate testing with GitHub Actions, and deploy resilient services to production.',
        category: 'Cloud & DevOps',
        level: 'Advanced',
        price: 0,
        thumbnail:
          'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80',
        instructor: instructor1._id,
        isPublished: true,
        lessons: [
          {
            title: 'Multi-Stage Docker Builds for Node & Vite',
            description: 'Shrinking container images and securing production runtimes.',
            content:
              'Separate build-time dependencies from runtime artifacts to keep container images fast, small, and predictable.',
            contentType: 'article',
            durationMinutes: 22,
            order: 1,
          },
          {
            title: 'Zero-Downtime Health Checks & Environment Config',
            description: 'Managing secrets, readiness probes, and graceful shutdowns.',
            content:
              'Handle SIGTERM properly so active MongoDB connections and HTTP requests drain cleanly during deployments.',
            contentType: 'article',
            durationMinutes: 18,
            order: 2,
          },
        ],
      },
    ]);

    // Seed sample enrollments with progress
    const mernCourse = courses[0];
    const uiCourse = courses[1];
    const devopsCourse = courses[3];

    await Enrollment.create([
      {
        student: student1._id,
        course: mernCourse._id,
        completedLessons: [mernCourse.lessons[0]._id, mernCourse.lessons[1]._id],
        progress: 50,
      },
      {
        student: student1._id,
        course: uiCourse._id,
        completedLessons: uiCourse.lessons.map((l) => l._id),
        progress: 100,
        completedAt: new Date(),
      },
      {
        student: student2._id,
        course: mernCourse._id,
        completedLessons: [mernCourse.lessons[0]._id],
        progress: 25,
      },
      {
        student: student2._id,
        course: devopsCourse._id,
        completedLessons: [],
        progress: 0,
      },
    ]);

    console.log('Seed completed successfully!');
    console.log('Demo Accounts (password for all: Password123!):');
    console.log(`  Admin:      ${admin.email}`);
    console.log(`  Instructor: ${instructor1.email}`);
    console.log(`  Student:    ${student1.email}`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
