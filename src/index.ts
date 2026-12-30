import express, { type Request, type Response } from 'express';

const app = express();
const PORT = process.env.PORT || 4000;

app.get( "/health", ( req: Request, res: Response ) => {
    res.json( {
        "message" : "The TypeScript API is up and running"
    })
} );

app.listen( PORT, () => {
    console.log(`Server is up and listening on port ${PORT}`)
})
