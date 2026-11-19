const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, 'db/cursos.db'));
const users = db.prepare('SELECT name, email, password FROM users').all();
console.log('\n=== MECANISMO 3: bcrypt - Contraseñas hasheadas en base de datos ===\n');
users.forEach(u => {
  console.log('  Usuario  :', u.name);
  console.log('  Email    :', u.email);
  console.log('  Contraseña guardada (hash bcrypt $2b$):', u.password);
  console.log('  ---> Nunca se guarda la contraseña en texto plano.');
  console.log('');
});
