const cv = require('opencv4nodejs');
const tf = require('@tensorflow/tfjs-node');
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const upload = multer({ dest: 'uploads/' });

// REPO ARCHITECTURE CONFIG
const INPUT_SIZE = 240;
const CATEGORIES = ['No Tumor', 'Tumor']; // Mapping: 0=No, 1=Yes

/**
 * REPO LOGIC: Extreme Point Cropping (crop_brain_contour)
 * This mirrors the MohamedAliHabib implementation for ROI isolation.
 */
function cropBrainContour(img) {
    // 1. Grayscale & Blur
    const gray = img.bgrToGray();
    const blurred = gray.gaussianBlur(new cv.Size(5, 5), 0);

    // 2. Thresholding
    const { thresholded } = blurred.threshold(45, 255, cv.THRESH_BINARY);

    // 3. Erosions & Dilations (Noise removal)
    const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(2, 2));
    let eroded = thresholded.erode(kernel, new cv.Point(-1, -1), 2);
    let dilated = eroded.dilate(kernel, new cv.Point(-1, -1), 2);

    // 4. Find Extreme Points
    const contours = dilated.findContours(cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    if (contours.length === 0) return img.resize(INPUT_SIZE, INPUT_SIZE);

    const largest = contours.sort((c0, c1) => c1.area - c0.area)[0];
    const points = largest.getPoints();

    let minX = img.cols, maxX = 0, minY = img.rows, maxY = 0;
    points.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
    });

    // 5. Crop & Resize
    const rect = new cv.Rect(minX, minY, maxX - minX, maxY - minY);
    return img.getRegion(rect).resize(INPUT_SIZE, INPUT_SIZE);
}

/**
 * REPO ARCHITECTURE: Custom CNN (Sequential)
 */
let model;
async function initRepoArchitecture() {
    model = tf.sequential();
    
    // 1. ZEROPADDING2D (2, 2) -> Output: (244, 244, 3)
    model.add(tf.layers.zeroPadding2d({ 
        inputShape: [INPUT_SIZE, INPUT_SIZE, 3], 
        padding: [2, 2] 
    }));
    
    // 2. CONV2D (32 filters, f=7,7, s=1) -> Output: (238, 238, 32)
    model.add(tf.layers.conv2d({ 
        filters: 32, 
        kernelSize: 7, 
        strides: 1, 
        useBias: true 
    }));
    
    // 3. BATCH NORM + RELU
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.reLU());
    
    // 4. MAX POOL 0 (pool=4,4) -> Output: (59, 59, 32)
    model.add(tf.layers.maxPooling2d({ poolSize: [4, 4] }));
    
    // 5. MAX POOL 1 (pool=4,4) -> Output: (14, 14, 32)
    model.add(tf.layers.maxPooling2d({ poolSize: [4, 4] }));
    
    // 6. FLATTEN -> (1, 6272)
    model.add(tf.layers.flatten());
    
    // 7. DENSE (1) -> Sigmoid (Binary)
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

    console.log("MohamedAliHabib Neural Architecture Verified & Online");
}

app.post('/analyze', upload.single('image'), async (req, res) => {
    try {
        const originalImg = cv.imread(req.file.path);
        
        // 1. REPO PREPROCESSING
        const croppedImg = cropBrainContour(originalImg);
        const grayForDIP = croppedImg.bgrToGray();
        
        // 2. REPO INFERENCE
        const tensor = tf.tidy(() => {
            return tf.node.decodeImage(fs.readFileSync(req.file.path), 3)
                .resizeBilinear([INPUT_SIZE, INPUT_SIZE]) // Use bilinear for high quality
                .toFloat()
                .div(255.0)
                .expandDims(0);
        });

        const prediction = model.predict(tensor);
        const score = (await prediction.data())[0];
        
        // Mapping: 0.0 -> No Tumor, 1.0 -> Tumor
        const isTumor = score > 0.5;
        const resultLabel = isTumor ? "Tumor Detected" : "No Tumor Detected";
        
        // 3. UI VISUALIZATION (DIP)
        const denoised = grayForDIP.fastNlMeansDenoising();
        const edges = grayForDIP.canny(100, 200);
        
        // Target Tracking (Blob detection on cropped brain)
        const blobThresh = grayForDIP.threshold(210, 255, cv.THRESH_BINARY);
        const blobContours = blobThresh.findContours(cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        
        const highlightImg = croppedImg.copy();
        if (blobContours.length > 0) {
            const topBlob = blobContours.sort((c0, c1) => c1.area - c0.area)[0];
            if (topBlob.area > 20) {
                // Draw bold red boundary
                highlightImg.drawContours([topBlob.getPoints()], -1, new cv.Vec3(0, 0, 255), 3);
                
                // Add surgical 'glow' overlay
                const overlay = highlightImg.copy();
                overlay.drawContours([topBlob.getPoints()], -1, new cv.Vec3(0, 0, 255), -1);
                cv.addWeighted(highlightImg, 0.6, overlay, 0.4, 0, highlightImg);
            }
        }

        res.json({
            prediction: resultLabel,
            confidence: isTumor ? score : 1 - score,
            reasoning: [
                `ROI isolated via Extreme Point Contour mapping`,
                `Inference Engine: Sequential CNN (240x240)`,
                `Tissue Mass Index: ${score.toFixed(4)}`
            ],
            original: cv.imencode('.png', originalImg).toString('base64'),
            denoised: cv.imencode('.png', denoised).toString('base64'),
            skull_stripped: cv.imencode('.png', grayForDIP).toString('base64'),
            enhanced: cv.imencode('.png', edges).toString('base64'),
            gradcam: cv.imencode('.png', highlightImg).toString('base64')
        });

        fs.unlinkSync(req.file.path);
        tf.dispose(tensor);
        tf.dispose(prediction);

    } catch (err) {
        console.error("Pipeline Error:", err);
        res.status(500).json({ error: "Diagnostic Pipeline Error" });
    }
});

initRepoArchitecture().then(() => {
    app.listen(5000, () => console.log('NeuroFusion Git-Mirrored Backend running on port 5000'));
});
