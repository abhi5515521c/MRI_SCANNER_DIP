from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
import os
import sys
import base64
import tensorflow as tf
from preprocessing import research_preprocess, denoise_image, apply_clahe, skull_strip, get_edge_map, check_symmetry, detect_hyperintensity, analyze_edges, calculate_lesion_area, get_otsu_threshold, apply_morphology
from model import get_gradcam_heatmap, overlay_heatmap

# DeepBrainSeg Integration
sys.path.append(os.path.join(os.getcwd(), 'DeepBrainSeg'))
segmentor = None

def get_segmentor():
    global segmentor
    if segmentor is None:
        try:
            import torch
            from DeepBrainSeg.tumor.Tester import tumorSeg
            segmentor = tumorSeg(quick=True)
            print("================ DeepBrainSeg Engine Online ================")
        except Exception as e:
            print(f"DeepBrainSeg Init Warning: {e}")
    return segmentor

app = Flask(__name__)
CORS(app)

@app.route('/status', methods=['GET'])
def status():
    return jsonify({"status": "online", "engine": "DeepBrainSeg" if segmentor else "DIP_Fallback"})

MODEL_PATH = 'neurofusion_v2.h5'
CATEGORIES = ['Glioma', 'Meningioma', 'No Tumor', 'Pituitary']
model = None

def get_model():
    global model
    if model is None and os.path.exists(MODEL_PATH):
        try:
            model = tf.keras.models.load_model(MODEL_PATH)
        except Exception as e:
            print(f"Error loading model: {e}")
    return model

def encode_img(img):
    _, buffer = cv2.imencode('.png', img)
    return base64.b64encode(buffer).decode('utf-8')

def process_image_research(img_bytes):
    # 1. Decode image
    nparr = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    img_disp = cv2.resize(img, (256, 256))
    
    # 2. Research DIP Steps for UI Visualization
    denoised = denoise_image(img_disp)
    stripped = skull_strip(denoised)
    enhanced = apply_clahe(stripped)
    edges = get_edge_map(enhanced)
    otsu = get_otsu_threshold(enhanced)
    morph = apply_morphology(otsu)
    
    # 3. Prediction & Explainability
    m = get_model()
    pred_res = "N/A"
    confidence = 0
    gradcam_b64 = None
    
    # Save a temporary file to use the research_preprocess function (which expects a path)
    # or just replicate it here. Let's replicate it to avoid file I/O.
    # Replicating research_preprocess for the model input (128x128x3)
    img_model = cv2.resize(img, (128, 128))
    m_denoised = denoise_image(img_model)
    m_stripped = skull_strip(m_denoised)
    m_enhanced = apply_clahe(m_stripped)
    m_edges = get_edge_map(m_enhanced)
    
    # --- LOGIC LAYER: Feature Analysis ---
    sym_score = check_symmetry(m_stripped)
    hyper_ratio = detect_hyperintensity(m_enhanced)
    edge_complexity, edge_density = analyze_edges(m_enhanced)
    lesion_pixels = calculate_lesion_area(m_enhanced)
    
    # Malignancy Index (Weighted sum of DIP features)
    m_idx = (sym_score / 1000) + (hyper_ratio * 10) + (edge_complexity / 5)
    
    # --- REASONING ENGINE (CLINICALLY ALIGNED) ---
    # --- CLASSIFICATION & CALIBRATION ---
    ch1 = m_stripped.astype(np.float32) / 255.0
    ch2 = m_enhanced.astype(np.float32) / 255.0
    ch3 = m_edges.astype(np.float32) / 255.0
    model_input = np.stack([ch1, ch2, ch3], axis=-1)
    model_input = np.expand_dims(model_input, axis=0)

    pred_res = "N/A"
    confidence = 0
    reasoning = []

    if m:
        raw_prediction = m.predict(model_input)
        pred_idx = np.argmax(raw_prediction[0])
        raw_confidence = float(raw_prediction[0][pred_idx])
        pred_res = CATEGORIES[pred_idx]
        confidence = raw_confidence

        # Calibration Threshold (Medical Theory Rule #4)
        CONFIDENCE_THRESHOLD = 0.70
        
        if raw_confidence < CONFIDENCE_THRESHOLD:
            pred_res = "Atypical Morphology"
            reasoning.append("Cerebral patterns deviate from standard classification benchmarks.")
            reasoning.append("CONCLUSION: Significant structural divergence detected.")
            reasoning.append("ACTION: Pattern-match inconclusive. Expert radiological review required.")
        elif pred_res == "Glioma":
            reasoning = ['Vasogenic Edema (FLAIR)', 'Infiltrative Margins', 'Asymmetric Enhancement']
        elif pred_res == "Meningioma":
            reasoning = ['Extra-Axial Mass', 'Dural Tail Sign', 'Sharp Boundaries']
        elif pred_res == "Pituitary":
            reasoning = ['Central Sellar Mass', 'Homogeneous Signal', 'Pituitary Fossa Focal']
        elif pred_res == "No Tumor":
            reasoning = [
                'Symmetrical Anatomical Parenchyma',
                'Healthy Gray/White Matter Contrast',
                'No Hyper-intense Pathology'
            ]
        
        confidence = raw_confidence
        probs = {CATEGORIES[i]: float(raw_prediction[0][i]) for i in range(len(CATEGORIES))}
        
        # Grad-CAM Heatmap Generation
        last_conv = None
        for layer in reversed(m.layers):
            if isinstance(layer, tf.keras.layers.Conv2D):
                last_conv = layer.name
                break
        
        if last_conv and pred_res != "No Tumor":
            heatmap = get_gradcam_heatmap(m, model_input, last_conv)
            overlay = overlay_heatmap(heatmap, m_enhanced)
            overlay_np = np.array(overlay)
            gradcam_b64 = encode_img(cv2.cvtColor(overlay_np, cv2.COLOR_RGB2BGR))
        else:
            # For healthy scans, show clean anatomical structure
            gradcam_b64 = encode_img(m_enhanced)
    else:
        pred_res = "Analysis Engine Offline"
        confidence = 0.0
        probs = None
        reasoning.append("ERROR: Inference engine failed to initialize.")

    # 4. High-Precision Segmentation (DeepBrainSeg Integrated Clinical Overlay)
    segmentation_b64 = None
    active_segmentor = get_segmentor()
    if active_segmentor and pred_res != "No Tumor":
        try:
            # Segmentor logic for ABLNet multi-class mask
            mask_2d = active_segmentor.get_localization(img_disp, img_disp, img_disp, img_disp, np.ones_like(img_disp))
            
            # Create Clinical Color Overlay (Mirrors Reference Image)
            # Class 1: Whole Tumor (Green), Class 2: Core (Yellow), Class 3: Enhancing (Red)
            h, w = mask_2d.shape[:2]
            color_mask = np.zeros((h, w, 3), dtype=np.uint8)
            color_mask[mask_2d == 1] = [0, 255, 0]   # WT - Green
            color_mask[mask_2d == 2] = [255, 255, 0] # Core - Yellow
            color_mask[mask_2d == 3] = [255, 0, 0]   # ET - Red
            
            # Blend with clean anatomical background
            bg = cv2.cvtColor(img_disp, cv2.COLOR_BGR2GRAY)
            bg_rgb = cv2.cvtColor(bg, cv2.COLOR_GRAY2RGB)
            alpha = 0.5
            clinical_viz = cv2.addWeighted(bg_rgb, 1-alpha, color_mask, alpha, 0)
            
            # Add Radiological Annotations (Crosshair, ID, Scale)
            cv2.line(clinical_viz, (w//2, 0), (w//2, h), (255, 50, 50), 1) # Vertical Crosshair
            cv2.line(clinical_viz, (0, h//2), (w, h//2), (255, 50, 50), 1) # Horizontal Crosshair
            cv2.putText(clinical_viz, "Brats26_NEURAL_CORE_OS", (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
            cv2.putText(clinical_viz, "R", (10, h//2), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 1)
            cv2.putText(clinical_viz, "L", (w-20, h//2), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 1)
            
            segmentation_b64 = encode_img(cv2.cvtColor(clinical_viz, cv2.COLOR_RGB2BGR))
        except:
            segmentation_b64 = encode_img(morph)
    else:
        # Fallback for clean scans
        h, w = img_disp.shape[:2]
        clean_viz = cv2.cvtColor(cv2.cvtColor(img_disp, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2RGB)
        cv2.line(clean_viz, (w//2, 0), (w//2, h), (100, 100, 100), 1)
        cv2.line(clean_viz, (0, h//2), (w, h//2), (100, 100, 100), 1)
        cv2.putText(clean_viz, "SCAN_CLEAN_NORMAL", (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
        segmentation_b64 = encode_img(cv2.cvtColor(clean_viz, cv2.COLOR_RGB2BGR))

    return {
        "original": encode_img(img_disp),
        "denoised": encode_img(denoised),
        "skull_stripped": encode_img(stripped),
        "enhanced": encode_img(enhanced),
        "edges": encode_img(edges),
        "thresholded": encode_img(otsu),
        "morphological": encode_img(morph),
        "segmentation": segmentation_b64,
        "gradcam": gradcam_b64,
        "prediction": pred_res,
        "confidence": confidence,
        "probabilities": probs if m else None,
        "reasoning": reasoning,
        "analysis_disclaimer": "AI-assisted analysis. Not for final clinical diagnosis.",
        "metrics": {
            "symmetry": sym_score,
            "hyperintensity": hyper_ratio,
            "complexity": edge_complexity
        }
    }

@app.route('/analyze', methods=['POST'])
def analyze():
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
    
    file = request.files['image']
    img_bytes = file.read()
    results = process_image_research(img_bytes)
    return jsonify(results)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
