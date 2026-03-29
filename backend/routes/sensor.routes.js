import express from 'express';
import { receiveSensorData } from '../controller/sensor.controller.js';

const router = express.Router();

// Apply middleware to the route
router.post('/', receiveSensorData);

export default router;