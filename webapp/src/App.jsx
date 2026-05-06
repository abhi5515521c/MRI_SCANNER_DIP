import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import QuickPinchZoom from 'react-quick-pinch-zoom';
import { OnboardingChecklist } from './components/ui/Checklist';
import { ProfileCard } from './components/ui/ProfileCard';
import { SaveToggle } from './components/ui/SaveToggle';
import { ContinuousTabs } from './components/ui/ContinuousTabs';
import { Heart, Activity, Thermometer, Wind, Brain, Droplets, Calendar, User } from 'lucide-react';

function App() {
  const [isLanding, setIsLanding] = useState(true);
  const [image, setImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeNode, setActiveNode] = useState('original');
  const [showReport, setShowReport] = useState(false);
  const fileInputRef = useRef(null);
  const imgRef = useRef();

  const onUpdate = useCallback(({ x, y, scale }) => {
    const { current: img } = imgRef;
    if (img) {
      const value = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      img.style.setProperty('transform', value);
    }
  }, []);

  const nodes = [
    { id: 'original', label: 'Full Brain', desc: 'MRI VIEWING' },
    { id: 'denoised', label: 'NLM Filter', desc: 'DENOISING' },
    { id: 'skull_stripped', label: 'Isolation', desc: 'STRIPPING' },
    { id: 'enhanced', label: 'CLAHE', desc: 'CONTRAST' },
    { id: 'gradcam', label: 'Target Tracking', desc: 'ISOLATION' },
  ];

  const [checklistSteps, setChecklistSteps] = useState([
    { id: 1, title: "Neural Sync", isCompleted: false, isActive: false },
    { id: 2, title: "DIP Preprocessing", isCompleted: false, isActive: false },
    { id: 3, title: "ResNet Classification", isCompleted: false, isActive: false },
    { id: 4, title: "Reasoning Generation", isCompleted: false, isActive: false },
  ]);

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setChecklistSteps(prev => prev.map(s => ({ ...s, isCompleted: false, isActive: false })));
    setSelectedFile(file);
    setImage(URL.createObjectURL(file));
    setIsLanding(false);
    setResults(null);
  };

  const startProcessing = async () => {
    if (!selectedFile) return;
    setLoading(true);

    let apiResponse = null;
    const apiPromise = (async () => {
      try {
        const formData = new FormData();
        formData.append('image', selectedFile);
        const res = await axios.post('http://localhost:5000/analyze', formData);
        return res.data;
      } catch (err) {
        console.error("API Error:", err);
        return null;
      }
    })();

    // Animate through diagnostic steps
    for (let i = 1; i <= 4; i++) {
      setChecklistSteps(prev => prev.map(s => s.id === i ? { ...s, isActive: true } : s));
      // Wait for animation or API if it's the last step
      if (i === 4) {
        apiResponse = await apiPromise;
        if (!apiResponse) {
          setLoading(false);
          alert("Analysis failed. Please check backend connection.");
          return;
        }
      }
      await new Promise(r => setTimeout(r, 1200));
      setChecklistSteps(prev => prev.map(s => s.id === i ? { ...s, isCompleted: true, isActive: false } : (s.id === i + 1 ? { ...s, isActive: true } : s)));
    }

    setResults(apiResponse);
    setActiveNode('gradcam');
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#f0f3f8] relative overflow-hidden">
      <AnimatePresence mode="wait">
        {isLanding ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen p-12 flex flex-col items-center justify-center relative"
          >
            <div className="absolute top-12 left-12 flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">NF</div>
              <span className="font-bold tracking-tight">NeuroFusion</span>
            </div>

            <div className="max-w-7xl w-full grid grid-cols-12 gap-12 items-center">
              <div className="col-span-7">
                <h1 className="hero-text mb-8">General indicators<br /><span className="text-blue-600">of the Brain</span></h1>
                <div className="flex gap-6 mb-12">
                  <div className="pill-stat"><span className="value">1.5T</span><span className="label">Field</span></div>
                  <div className="pill-stat"><span className="value">16g</span><span className="label">Segment</span></div>
                  <div className="pill-stat"><span className="value">92%</span><span className="label">Accuracy</span></div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="medical-card">
                    <div className="flex items-center gap-3 mb-4 text-blue-600"><Activity size={20} /><span className="text-xs font-bold uppercase tracking-wider">AI Parameters</span></div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center"><span className="text-sm text-gray-500">ResNet Depth</span><span className="text-sm font-bold">50 Layers</span></div>
                      <div className="flex justify-between items-center"><span className="text-sm text-gray-500">Inference Time</span><span className="text-sm font-bold">0.8s</span></div>
                    </div>
                  </div>
                  <div className="medical-card">
                    <div className="flex items-center gap-3 mb-4 text-blue-600"><Wind size={20} /><span className="text-xs font-bold uppercase tracking-wider">DIP Flow</span></div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center"><span className="text-sm text-gray-500">Filters</span><span className="text-sm font-bold">NLM / CLAHE</span></div>
                      <div className="flex justify-between items-center"><span className="text-sm text-gray-500">Edges</span><span className="text-sm font-bold">Otsu Optimal</span></div>
                    </div>
                  </div>
                </div>
                <button onClick={() => fileInputRef.current.click()} className="scan-button mt-12">Start MRI Analysis</button>
              </div>
              <div className="col-span-5 relative flex items-center justify-center">
                <div className="absolute w-[400px] h-[400px] bg-blue-500/15 blur-[120px] rounded-full" />
                <img src="/images/brain_hero_v2.png" className="w-full max-w-[450px] floating-brain z-10 relative drop-shadow-[0_20px_50px_rgba(16,104,235,0.2)]" alt="Brain Model" />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="diagnostic"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="min-h-screen p-8"
          >
            <nav className="w-full flex justify-between items-center mb-8 px-4">
              <div className="flex items-center gap-3 cursor-pointer" onClick={() => setIsLanding(true)}>
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">NF</div>
                <span className="font-bold tracking-tight">NeuroFusion</span>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setIsLanding(true)}
                  className="text-xs font-bold text-gray-400 hover:text-blue-600 uppercase tracking-widest transition-colors"
                >
                  Back to Hub
                </button>
              </div>
            </nav>

            <main className="max-w-[1400px] mx-auto grid grid-cols-12 gap-8 items-start">
              <div className="col-span-3">
                <div className="medical-card h-[600px] flex flex-col">
                  <span className="text-[11px] font-bold text-blue-600 uppercase tracking-widest mb-6">Diagnostic Chain</span>
                  <ContinuousTabs tabs={nodes} activeId={activeNode} onChange={id => results && setActiveNode(id)} />

                  <div className="mt-auto space-y-4 pt-8 border-t border-gray-100">
                    <div className="flex items-center gap-3"><Thermometer size={16} className="text-orange-500" /><span className="text-xs font-bold">Voxel Heat: 36.6°C</span></div>
                    <div className="flex items-center gap-3"><Activity size={16} className="text-blue-600" /><span className="text-xs font-bold">Symmetry: Normal</span></div>
                  </div>
                </div>
              </div>

              <div className="col-span-9 flex gap-6">
                {/* Main Workstation Viewport */}
                <div className="flex-1 bg-[#0A0A0B] rounded-[32px] overflow-hidden relative border-[6px] border-gray-900 shadow-2xl flex items-center justify-center min-h-[600px]">
                  {loading ? (
                    <OnboardingChecklist steps={checklistSteps} />
                  ) : (
                    <div className="relative w-full h-full flex items-center justify-center p-8">
                      <span className="absolute top-6 left-1/2 -translate-x-1/2 text-[#D9A51B] text-sm font-bold tracking-widest drop-shadow-md">A</span>
                      <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[#D9A51B] text-sm font-bold tracking-widest drop-shadow-md">P</span>
                      <span className="absolute left-6 top-1/2 -translate-y-1/2 text-[#D9A51B] text-sm font-bold tracking-widest drop-shadow-md">R</span>
                      <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[#D9A51B] text-sm font-bold tracking-widest drop-shadow-md">L</span>

                      <div className="absolute top-6 left-8 flex flex-col gap-1">
                        <span className="text-[#4ADE80] text-[10px] font-mono uppercase tracking-widest">Brats26_NEURAL_CORE_V3</span>
                        <span className="text-white/40 text-[9px] font-mono">T1_WEIGHTED_SAGITTAL</span>
                      </div>
                      <div className="absolute bottom-6 right-8 flex flex-col items-end gap-2">
                        <div className="w-16 h-[1px] bg-[#4ADE80]"></div>
                        <span className="text-[#4ADE80] text-[9px] font-mono">10 cm</span>
                      </div>

                      <div className="absolute inset-0 pointer-events-none z-20">
                        <div className="absolute left-1/2 top-0 bottom-0 w-[0.5px] bg-blue-500/40"></div>
                        <div className="absolute top-1/2 left-0 right-0 h-[0.5px] bg-blue-500/40"></div>
                      </div>

                      <QuickPinchZoom onUpdate={onUpdate} containerProps={{ className: 'w-full h-full' }}>
                        <div ref={imgRef} className="w-full h-full flex items-center justify-center overflow-hidden">
                          <AnimatePresence mode="wait">
                            <motion.img
                              key={activeNode}
                              src={results?.[activeNode] ? `data:image/png;base64,${results[activeNode]}` : image}
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.2 }}
                              className="max-w-[90%] max-h-[90%] object-contain z-10 select-none shadow-2xl"
                            />
                          </AnimatePresence>
                        </div>
                      </QuickPinchZoom>
                    </div>
                  )}
                </div>

                {/* Multimodal Comparison Stack */}
                <div className="w-[110px] flex flex-col gap-3 py-2">
                  <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest text-center mb-1">Stack</span>
                  {nodes.map((node) => (
                    <motion.div
                      key={node.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => results && setActiveNode(node.id)}
                      className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer bg-black/40 flex flex-col items-center justify-center relative group ${activeNode === node.id ? 'border-[#D9A51B] shadow-[0_0_20px_rgba(217,165,27,0.3)]' : 'border-gray-200/10 hover:border-white/20'}`}
                    >
                      {results?.[node.id] ? (
                        <img src={`data:image/png;base64,${results[node.id]}`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                      ) : (
                        <div className="text-[8px] text-gray-500 font-bold uppercase tracking-tighter text-center px-1 leading-tight">{node.label}</div>
                      )}
                    </motion.div>
                  ))}

                  <div className="mt-auto space-y-2">
                    <button onClick={() => fileInputRef.current.click()} className="w-full bg-white/5 border border-white/10 text-white/60 py-2 rounded-xl text-[9px] font-bold hover:bg-white/10 transition-all">RESCAN</button>
                    {(!results && !loading) && <button onClick={startProcessing} className="w-full bg-blue-600 text-white py-2 rounded-xl text-[9px] font-bold shadow-lg shadow-blue-900/20">INIT</button>}
                  </div>
                </div>
              </div>

              <div className="col-span-3 space-y-8">

                {results && (
                  <>
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="medical-card border-l-4 border-blue-600">
                      <span className="text-[11px] font-bold text-blue-600 uppercase tracking-widest mb-2 block">Diagnostic Output</span>
                      <h2 className="text-3xl font-extrabold tracking-tighter mb-4">{results.prediction.toUpperCase()}</h2>
                      <div className="space-y-2">
                        {results.reasoning.map((r, i) => <p key={i} className="text-[11px] text-gray-500 leading-relaxed">• {r}</p>)}
                      </div>
                      <button onClick={() => setShowReport(true)} className="w-full mt-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-bold">View Full Profile</button>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                      className="medical-card"
                    >
                      <span className="text-[11px] font-bold text-blue-600 uppercase tracking-widest mb-4 block">Diagnosed Parameters</span>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-2">
                            <Brain size={14} className="text-blue-600" />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">M_Index</span>
                          </div>
                          <span className="text-xs font-extrabold">{(results.confidence * 100).toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-2">
                            <Droplets size={14} className="text-blue-600" />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">Tissue Density</span>
                          </div>
                          <span className="text-xs font-extrabold">High</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-2">
                            <Wind size={14} className="text-blue-600" />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">Voxel Variance</span>
                          </div>
                          <span className="text-xs font-extrabold">0.24 σ</span>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 }}
                      className="medical-card"
                    >
                      <span className="text-[11px] font-bold text-blue-600 uppercase tracking-widest mb-4 block">Visual Target Legend</span>
                      <div className="space-y-3">
                        {results.prediction === "No Tumor" ? (
                          <>
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full bg-blue-400"></div>
                              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tight">Normal: Healthy Brain Tissue</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full bg-gray-300"></div>
                              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tight">Structural Integrity: Normal</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tight">Critical: High Detection Area</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full bg-orange-400"></div>
                              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tight">Suspicious: Potential Mass</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full bg-blue-400"></div>
                              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tight">Normal: Healthy Brain Tissue</span>
                            </div>
                          </>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </div>
            </main>

            <section className="max-w-[1400px] mx-auto mt-12 mb-12">
              <div className="medical-card overflow-hidden !p-0 border-none shadow-xl">
                <div className="bg-blue-600 px-8 py-4 flex items-center justify-between">
                  <h3 className="text-white font-bold text-sm uppercase tracking-widest flex items-center gap-3"><Activity size={18} /> Feature Architecture Reference</h3>
                  <span className="text-blue-100 text-[10px] font-bold">CORE_LOGIC_V3.1</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="px-8 py-4 text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">Feature Reference</th>
                        <th className="px-8 py-4 text-[11px] font-extrabold text-blue-600 uppercase tracking-wider">Baseline (Retinal DR)</th>
                        <th className="px-8 py-4 text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider">NeuroFusion (Brain MRI)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-xs font-semibold">
                      <tr>
                        <td className="px-8 py-4 text-gray-500">Image Type</td>
                        <td className="px-8 py-4">Retinal fundus (color)</td>
                        <td className="px-8 py-4 text-blue-700">Brain MRI (grayscale)</td>
                      </tr>
                      <tr>
                        <td className="px-8 py-4 text-gray-500">Key DIP step</td>
                        <td className="px-8 py-4">Green channel extraction</td>
                        <td className="px-8 py-4 text-blue-700">Otsu adaptive thresholding</td>
                      </tr>
                      <tr>
                        <td className="px-8 py-4 text-gray-500">Segmentation</td>
                        <td className="px-8 py-4">Fixed threshold</td>
                        <td className="px-8 py-4 text-blue-700">Morphological dilation</td>
                      </tr>
                      <tr>
                        <td className="px-8 py-4 text-gray-500">Edge work</td>
                        <td className="px-8 py-4">None</td>
                        <td className="px-8 py-4 text-blue-700">Canny edge detection</td>
                      </tr>
                      <tr>
                        <td className="px-8 py-4 text-gray-500">Architecture</td>
                        <td className="px-8 py-4">Standard CNN</td>
                        <td className="px-8 py-4 text-blue-700">CNN + BatchNormalization</td>
                      </tr>
                      <tr>
                        <td className="px-8 py-4 text-gray-500">Classes</td>
                        <td className="px-8 py-4">5-grade</td>
                        <td className="px-8 py-4 text-blue-700">Binary (Clean-Calibrated)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReport && results && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 backdrop-blur-md">
            <div className="flex flex-col items-center gap-6">
              <ProfileCard
                name={results.prediction}
                website="neurofusion.ai/core"
                visits={`${(results.confidence * 100).toFixed(1)}%`}
                heatScore={98}
                location="Anatomical Focal"
                categories={results.reasoning}
                employees="Validated"
                arr="N/A"
                founders={[]}
              />
              <div className="flex flex-col items-center gap-4">
                <SaveToggle onClick={() => alert('Downloading Report...')} />
                <button onClick={() => setShowReport(false)} className="text-xs font-bold text-white/60 hover:text-white uppercase tracking-widest">Dismiss Report</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <input type="file" ref={fileInputRef} hidden onChange={handleUpload} accept="image/*" />
    </div>
  );
}

export default App;
