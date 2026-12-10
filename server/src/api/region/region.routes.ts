import express from 'express';

import * as controller from './region.controller';
import { listRegionsQuery } from './region.validation';

const router = express.Router();
const { validateQuery } = require('../../shared/middleware/validate');

router.get('/', validateQuery(listRegionsQuery), controller.list);

module.exports = router;
