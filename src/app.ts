import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { env } from "./utils/env";
import { URL_PREFIX } from "./utils/constants";
import router from "./routes";
import helmet from "helmet";
import cookieParser from "cookie-parser";

const app = express();

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);

        const allowedOrigins = [
            "http://localhost:3000",
            "https://blockchain-hq-frontend.vercel.app",
            "https://blockchainhq.xyz",
            "https://www.blockchainhq.xyz"
        ];

        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            console.log('Blocked origin:', origin);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Accept",
        "Origin",
        "Access-Control-Request-Method",
        "Access-Control-Request-Headers"
    ],
    exposedHeaders: ["Content-Range", "X-Content-Range"],
    preflightContinue: false,
    optionsSuccessStatus: 204
}));
app.options("*", cors());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

app.use(helmet());

app.use(bodyParser.json());
app.disable("x-powered-by");

app.use((req, res, next) => {
    console.log('Incoming request URL:', req.url);
    console.log('Query parameters:', req.query);
    next();
});

app.use(URL_PREFIX, router);

export default app;
