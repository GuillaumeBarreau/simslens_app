import express from 'express';

import * as controller from './game_version.controller';

const router = express.Router();

router.get('/', controller.list);

module.exports = router;
