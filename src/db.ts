import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

pool.on("error", (err) => {
    console.error("Unexpected error on idle database client:", err.message);
} );

const connectDB = async () => { 
    try { 
        const client = await pool.connect();
        const result = await client.query("SELECT NOW()");
        console.log("Database connected:", result.rows[0]);
        client.release();
    }
    catch (error) {
        console.error("Error connecting to the database:", error);
        process.exit(1);
    }
}

const disconnectDB = async () => {
    try {
        await pool.end();
        console.log( "Database connection closed." );
    } catch (error) {
        console.error( "Error closing the database connection:", error );
    }
}

export { connectDB, disconnectDB, pool };