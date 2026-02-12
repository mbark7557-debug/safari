import swaggerJsdoc from "swagger-jsdoc";
import { env } from "./env";

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Safarak API",
            version: "1.0.0",
            description: "API documentation for Safarak Bus Booking System",
        },
        servers: [
            {
                url: `http://localhost:${env.PORT}/api`,
                description: "Local Development Server",
            },
            {
                url: "https://safark-backend.onrender.com/api",
                description: "Production Server",
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                },
            },
        },
        security: [
            {
                bearerAuth: [],
            },
        ],
    },
    apis: ["./src/routes/*.ts", "./src/modules/**/*.route.ts"], // Path to the API docs
};

export const swaggerSpec = swaggerJsdoc(options);
