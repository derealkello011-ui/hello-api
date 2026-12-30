import express, { type Request, type Response } from 'express';
import {pool, connectDB, disconnectDB} from './db.js';
import healthRoute from './routes/healthRoute.js';
import { type Server } from 'http';

const app = express();
const PORT = process.env.PORT || 3000;

app.use( express.json() );
app.use( express.urlencoded( { extended: true } ) );

const baseRoute = "/api/v1";

app.get( baseRoute, ( req: Request, res: Response ) => {
    res.status( 200 ).json( { message: "Welcome to the Hello API!", author: "d3r3alk3ll0" } );
} );

app.use(baseRoute, healthRoute );

let server: Server | undefined;

const gracefulShutdown = async (signal: String) => { 
    console.log( `Received ${ signal }. Closing server and database connections...` );
    
    if ( server ) {
        server.close( async ( err ) => {
            console.log( "HTTP Server closed." );
            await disconnectDB();
            process.exit( 0 );
        } );
    }
    else { 
        await disconnectDB();
        process.exit( 0 );
    }

    setTimeout( () => {
        console.error( "Could not close connections in time, forcefully shutting down." );
        process.exit( 1 );
    }, 10000 ).unref();
}

process.on( "SIGINT", () => gracefulShutdown( "SIGINT" ) );
process.on( "SIGTERM", () => gracefulShutdown( "SIGTERM" ) );


connectDB().then(() => {
    server = app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    } );
}).catch((error) => {
    console.error("Failed to connect to the database:", error);
    process.exit(1);
});
