const { promisePool } = require('./db');

const createAllTables = async () => {
    try {
        console.log('📝 Creating database tables...\n');

        // 1. Users Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'member') DEFAULT 'member',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Users table created');

        // 2. Members Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS members (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT UNIQUE,
                phone VARCHAR(20) UNIQUE NOT NULL,
                national_id VARCHAR(20) UNIQUE NOT NULL,
                join_date DATE NOT NULL,
                status ENUM('active', 'inactive') DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Members table created');

        // 3. Contributions Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS contributions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                member_id INT NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                contribution_date DATE NOT NULL,
                payment_method VARCHAR(50) DEFAULT 'cash',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Contributions table created');

        // 4. Loans Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS loans (
                id INT AUTO_INCREMENT PRIMARY KEY,
                member_id INT NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                interest_rate DECIMAL(5,2) DEFAULT 0.00,
                total_amount DECIMAL(10,2),
                balance DECIMAL(10,2),
                status ENUM('pending', 'approved', 'rejected', 'active', 'paid') DEFAULT 'pending',
                purpose TEXT,
                issue_date DATE,
                due_date DATE,
                approved_by INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
                FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
            )
        `);
        console.log('✅ Loans table created');

        // 5. Repayments Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS repayments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                loan_id INT NOT NULL,
                member_id INT NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                repayment_date DATE NOT NULL,
                payment_method VARCHAR(50) DEFAULT 'cash',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE,
                FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Repayments table created');

        // 6. Transactions Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS transactions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                member_id INT,
                user_id INT,
                transaction_type ENUM('contribution', 'loan_disbursement', 'repayment', 'mpesa_payment') NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                reference VARCHAR(100),
                description TEXT,
                transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);
        console.log('✅ Transactions table created');

        // 7. Audit Logs Table
        await promisePool.execute(`
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT,
                action VARCHAR(255) NOT NULL,
                description TEXT,
                ip_address VARCHAR(45),
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);
        console.log('✅ Audit Logs table created');

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🎉 All tables created successfully!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating tables:', error.message);
        process.exit(1);
    }
};

createAllTables();