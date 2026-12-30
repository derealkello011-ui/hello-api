import express, { type Request, type Response } from 'express';
import {pool, connectDB, disconnectDB} from './db.js';
import healthRoute from './routes/healthRoute.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use( express.json() );
app.use( express.urlencoded( { extended: true } ) );

const baseRoute = "/api/v1";

app.get( baseRoute, ( req: Request, res: Response ) => {
    res.status( 200 ).json( { message: "Welcome to the Hello API!", author: "d3r3alk3ll0" } );
} );

app.use(baseRoute, healthRoute );

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    } );
}).catch((error) => {
    console.error("Failed to connect to the database:", error);
    process.exit(1);
});
