const {sequelize} = require('./db_conn');
const { dbConfig } = require('./config');
// Import models to ensure they are loaded before sync
require('../model/init-models');

// Test the database connection
const connectDb = async () => {
    try {
        await sequelize.authenticate();
        console.log('🔗 Database connection has been established successfully.');
        if (dbConfig.sync) {
            try {
                await sequelize.sync({ alter: dbConfig.alter });
                console.log(
                    `📊 Database tables synchronized successfully${dbConfig.alter ? ' (alter mode)' : ''}.`
                );
            } catch (syncError) {
                if (syncError?.parent?.code === '42501') {
                    console.error(
                        '❌ DB sync failed: database user lacks CREATE/ALTER permission on schema public.\n' +
                        '   Prod RDS (fcm_prod_user) cannot sync via Sequelize — use manual ALTER TABLE or ask DBA to grant schema rights.\n' +
                        '   For local dev sync, point .env at dev/QA DB and set DB_SYNC=yes + DB_ALTER=true.'
                    );
                }
                throw syncError;
            }
        }
    } catch (error) {
        console.error('Unable to connect to the database:', error);
        throw error; // Re-throw to handle in the calling code
    }
};

module.exports = {
    sequelize,
    connectDb
};