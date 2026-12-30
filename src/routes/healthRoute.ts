
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/ready", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW() as current_time");
        res.json({ current_time: result.rows[0].current_time });
    } catch (error) {
        console.error("Error occurred while checking readiness:", error);
        res.status(503).json({ error: "Service Unavailable" });
    }
});

router.get("/health", async (req, res) => {
    try {
        res.status( 200 ).json( { status: "healthy" } );
    } catch (error) {
        console.error("Error occurred while checking health:", error);
        res.status(503).json({ error: "Service Unavailable" });
    }
} );

export default router;
