const mysql = require('mysql2');
const fs = require('fs');
require('dotenv').config();

async function test() {
    console.log('Testing connection to:', process.env.DB_HOST);
    console.log('Port:', process.env.DB_PORT);
    console.log('Database:', process.env.DB_NAME);
    console.log('CA file exists:', fs.existsSync('./ca.pem'));

    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT,
            ssl: {
                ca: fs.readFileSync('./ca.pem'),
                rejectUnauthorized: true
            }
        });

        const promisePool = pool.promise();
        const connection = await promisePool.getConnection();
        console.log('✅ Connected successfully!');
        connection.release();
        process.exit(0);
    } catch (err) {
        console.error('❌ Failed:', err.message);
        process.exit(1);
    }
}

test();