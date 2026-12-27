import { Router } from 'express';
import { healthRouter } from './health.js';
import { metaRouter } from './meta.js';
import { authRouter } from './auth.js';
import { catalogRouter } from './catalog.js';
import { awsRouter } from './aws.js';
import { githubRouter } from './github.js';
import { accountRouter } from './account.js';

/** All API routes, mounted under /api (and health also at the root). */
export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(metaRouter);
apiRouter.use(authRouter);
apiRouter.use(catalogRouter);
apiRouter.use(awsRouter);
apiRouter.use(githubRouter);
apiRouter.use(accountRouter);
