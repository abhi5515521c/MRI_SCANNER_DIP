import cv2
import numpy as np

def denoise_image(image):
    """Applies Non-Local Means Denoising to preserve edges."""
    if len(image.shape) == 3:
        return cv2.fastNlMeansDenoisingColored(image, None, 10, 10, 7, 21)
    return cv2.fastNlMeansDenoising(image, None, 10, 7, 21)

def apply_clahe(image):
    """Applies Contrast Limited Adaptive Histogram Equalization."""
    if len(image.shape) == 3:
        image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    return clahe.apply(image)

def skull_strip(image):
    """
    Removes the skull and background using morphological operations.
    Returns a masked grayscale image.
    """
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
    
    # 1. Thresholding to create a mask
    _, mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    
    # 2. Find contours and keep the largest one (the brain)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return gray
    
    c = max(contours, key=cv2.contourArea)
    brain_mask = np.zeros_like(mask)
    cv2.drawContours(brain_mask, [c], -1, 255, -1)
    
    # 3. Apply morphological closing to fill holes in the brain mask
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    brain_mask = cv2.morphologyEx(brain_mask, cv2.MORPH_CLOSE, kernel)
    
    # 4. Mask the original image
    stripped = cv2.bitwise_and(gray, gray, mask=brain_mask)
    return stripped

def get_edge_map(image):
    """Generates a multi-scale edge map using Sobel operators."""
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
        
    sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
    sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
    edges = cv2.magnitude(sobelx, sobely)
    edges = np.uint8(np.absolute(edges))
    return edges

def research_preprocess(img_path, target_size=(128, 128)):
    """
    Combines DIP steps into a 3-channel synthetic RGB image.
    Channel 0: Raw (Normalized)
    Channel 1: CLAHE Enhanced
    Channel 2: Edge Map
    """
    img = cv2.imread(img_path)
    if img is None:
        return None
    img = cv2.resize(img, target_size)
    
    # 1. Denoise
    denoised = denoise_image(img)
    
    # 2. Skull Strip
    stripped = skull_strip(denoised)
    
    # 3. Contrast Enhancement
    enhanced = apply_clahe(stripped)
    
    # 4. Edge Map
    edges = get_edge_map(enhanced)
    
    # 5. Stack Channels
    # Normalize each channel to [0, 1]
    ch1 = stripped.astype(np.float32) / 255.0
    ch2 = enhanced.astype(np.float32) / 255.0
    ch3 = edges.astype(np.float32) / 255.0
    
    stack = np.stack([ch1, ch2, ch3], axis=-1)
    return stack

def check_symmetry(image):
    """Computes brain symmetry index by comparing left and right hemispheres."""
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
        
    h, w = gray.shape
    mid = w // 2
    left = gray[:, :mid]
    right = cv2.flip(gray[:, mid:], 1) # Flip right to compare
    
    # Resize to match in case of odd width
    right = cv2.resize(right, (left.shape[1], left.shape[0]))
    
    # Calculate Mean Squared Error between hemispheres
    mse = np.mean((left.astype("float") - right.astype("float")) ** 2)
    # Return a score where lower is more symmetric. 
    # Normal brain MSE is typically < 500. Tumor asymmetry can go > 1500.
    return float(mse)

def detect_hyperintensity(image, threshold_sigma=2):
    """Detects regions significantly brighter than the mean brain tissue."""
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
        
    # Focus only on the brain matter (ignore black background)
    brain_pixels = gray[gray > 10]
    if len(brain_pixels) == 0: return 0.0
    
    mean = np.mean(brain_pixels)
    std = np.std(brain_pixels)
    
    high_intensity_threshold = mean + (threshold_sigma * std)
    hyper_mask = cv2.threshold(gray, high_intensity_threshold, 255, cv2.THRESH_BINARY)[1]
    
    # Percentage of brain area that is hyperintense
    ratio = np.sum(hyper_mask > 0) / len(brain_pixels)
    return float(ratio)

def analyze_edges(image):
    """Measures edge irregularity and density."""
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
        
    edges = cv2.Canny(gray, 50, 150)
    density = np.sum(edges > 0) / (edges.shape[0] * edges.shape[1])
    
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    if not contours: return 0.0, float(density)
    
    max_complexity = 0
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area > 100:
            perimeter = cv2.arcLength(cnt, True)
            complexity = perimeter / (area ** 0.5)
            max_complexity = max(max_complexity, complexity)
            
    return float(max_complexity), float(density)

def calculate_lesion_area(image):
    """Computes the approximate area of detected regions in pixels."""
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
        
    _, thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
    area = np.sum(thresh > 0)
    return int(area)

def get_otsu_threshold(image):
    """Performs Otsu's binarization for region segmentation."""
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    return thresh

def apply_morphology(image):
    """Refines segments using morphological opening and closing."""
    kernel = np.ones((5,5), np.uint8)
    opening = cv2.morphologyEx(image, cv2.MORPH_OPEN, kernel)
    closing = cv2.morphologyEx(opening, cv2.MORPH_CLOSE, kernel)
    return closing
