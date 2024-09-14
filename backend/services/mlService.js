import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const defaultCheckoutVisionPython = path.resolve(
    projectRoot,
    '..',
    'Multimodal_classifier',
    '.venv',
    'Scripts',
    'python.exe'
);
const checkoutVisionScript = path.resolve(
    projectRoot,
    'ml',
    'checkout_vision',
    'infer.py'
);
const checkoutVisionTimeoutMs = Number(process.env.CHECKOUT_VISION_TIMEOUT_MS || 120000);

export const mlService = {
    triggerTraining: (driverScriptPath) => {
        return new Promise((resolve, reject) => {
            console.log(`[ML Service] Triggering: ${driverScriptPath}`);
            const pythonProcess = spawn('python', [driverScriptPath]);
            let output = '';
            let errorOutput = '';

            pythonProcess.stdout.on('data', (data) => {
                output += data.toString();
                console.log(data.toString());
            });

            pythonProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
                console.error(data.toString());
            });
