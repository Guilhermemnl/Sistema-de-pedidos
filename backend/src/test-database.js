

import { pool } from './config/database.js';

async function testDatabase() {
  try {
    const result = await pool.query(
      'SELECT current_database() AS banco, NOW() AS horario'
    );

    console.log('Conexão com PostgreSQL funcionando!');
    console.log('Resultado:', result.rows[0]);
  } catch (error) {
    console.error('Erro ao conectar ao PostgreSQL:', error);
  } finally {
    await pool.end();
  }
}

testDatabase();
