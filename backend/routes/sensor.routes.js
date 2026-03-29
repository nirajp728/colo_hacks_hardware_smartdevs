import express from 'express';
import { receiveSensorData } from '../controller/sensor.controller.js';

const router = express.Router();

// The base path will be defined in index.js, so here we just say '/'
// Meaning this will handle POST requests to whatever path this router is mounted on.
router.post('/', receiveSensorData);

export default router;