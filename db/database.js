const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

// En producción usa la variable de entorno DB_PATH (volumen Docker/Render)
// En desarrollo usa el directorio local db/
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'cursos.db');

let db;

function getDB() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDB() {
  const database = getDB();

  // Tabla de usuarios
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('admin','student')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Tabla de categorías
  database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    );
  `);

  // Tabla de cursos
  database.exec(`
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      instructor TEXT NOT NULL,
      duration TEXT NOT NULL,
      level TEXT NOT NULL CHECK(level IN ('Básico','Intermedio','Avanzado')),
      category_id INTEGER NOT NULL,
      image_url TEXT DEFAULT '',
      price REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );
  `);

  // Tabla de inscripciones
  database.exec(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (course_id) REFERENCES courses(id)
    );
  `);

  // Seed inicial solo si no hay datos
  const count = database.prepare('SELECT COUNT(*) as c FROM users').get();
  if (count.c === 0) {
    seedData(database);
  }

  console.log('✅ Base de datos inicializada correctamente.');
}

function seedData(database) {
  // Insertar categorías
  const insertCat = database.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
  ['Programación', 'Diseño', 'Marketing', 'Bases de Datos', 'DevOps'].forEach(cat =>
    insertCat.run(cat)
  );

  // Insertar usuario admin
  const hashedPassword = bcrypt.hashSync('Admin123!', 12);
  database
    .prepare(
      'INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
    )
    .run('Administrador', 'admin@cursos.com', hashedPassword, 'admin');

  // Insertar usuario estudiante demo
  const studentPass = bcrypt.hashSync('Student123!', 12);
  database
    .prepare(
      'INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
    )
    .run('Estudiante Demo', 'student@cursos.com', studentPass, 'student');

  // Insertar cursos de ejemplo
  const insertCourse = database.prepare(`
    INSERT INTO courses (title, description, instructor, duration, level, category_id, image_url, price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const coursesData = [
    ['JavaScript desde Cero', 'Aprende JavaScript moderno: ES6+, async/await, DOM y más. Ideal para principiantes.', 'Carlos López', '12 horas', 'Básico', 1, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg', 0],
    ['Node.js y Express API REST', 'Construye APIs robustas con Node.js, Express y bases de datos relacionales.', 'Ana Martínez', '20 horas', 'Intermedio', 1, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg', 299],
    ['Diseño UI/UX con Figma', 'Domina Figma y los principios de diseño de interfaces de usuario atractivas.', 'María González', '15 horas', 'Básico', 2, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/figma/figma-original.svg', 199],
    ['SQL y PostgreSQL Avanzado', 'Consultas complejas, optimización, índices y procedimientos almacenados.', 'Roberto Silva', '18 horas', 'Avanzado', 4, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-original.svg', 349],
    ['Docker y Kubernetes', 'Contenedores, orquestación y despliegue en la nube con Docker y Kubernetes.', 'Luis Torres', '25 horas', 'Avanzado', 5, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/docker/docker-original.svg', 499],
    ['Marketing Digital', 'SEO, SEM, redes sociales y analítica web para hacer crecer tu negocio.', 'Sofía Ramírez', '10 horas', 'Básico', 3, 'https://img.icons8.com/color/96/google-analytics.png', 149],
    ['React.js Completo', 'Hooks, Context API, Redux, React Router y mejores prácticas modernas.', 'Diego Hernández', '30 horas', 'Intermedio', 1, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg', 399],
    ['Python para Data Science', 'Pandas, NumPy, Matplotlib y Machine Learning con scikit-learn.', 'Elena Vásquez', '22 horas', 'Intermedio', 1, 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg', 449],
  ];

  coursesData.forEach(course => insertCourse.run(...course));
  console.log('🌱 Datos semilla insertados.');
}

module.exports = { getDB, initDB };
