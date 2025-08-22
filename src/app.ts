import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import courseRoutes from './routes/course.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import supportRoutes from './routes/support.routes.js';
import portfolioRoutes from './routes/portfolio.routes.js';
import { errorHandler, notFound } from './middleware/error.js';
import enrollmentRoutes from './routes/enrollment.routes.js';
import attemptRoutes from "./routes/attempt.routes.js";
import eventRoutes from "./routes/event.routes";
import attendanceRoutes from "./routes/attendance.routes";

const app = express();

app.use(helmet());
app.use(morgan('dev'));

const corsOptions = {
  origin: (origin, cb) => {
    // allow non-browser tools (no Origin header)
    if (!origin) return cb(null, true);

    const allowList = [
      'http://localhost:5173',
      'http://localhost:8080',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:8080',
    ];
    const lan8080 = /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:8080$/;

    if (allowList.includes(origin) || lan8080.test(origin)) {
      return cb(null, true);
    }
    return cb(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true, // needed if you send cookies/Authorization
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  optionsSuccessStatus: 204, // nicer for legacy browsers
};

app.use(cors(corsOptions));
// Explicitly handle preflight for all routes (some proxies/frameworks need this)
app.options('*', cors(corsOptions));

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use(limiter);

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/portfolios', portfolioRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/attempts', attemptRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/attendances", attendanceRoutes);


app.use(notFound);
app.use(errorHandler);

export default app;
