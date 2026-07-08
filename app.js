/* app.js - Frontend Webcam Capture and Analysis Logic */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize Lucide Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // 2. DOM Elements Selection
    // Camera Area Elements
    const webcamVideo = document.getElementById("webcamVideo");
    const captureCanvas = document.getElementById("captureCanvas");
    const liveIndicator = document.getElementById("liveIndicator");
    
    // Camera Screen Overlays
    const screenPermission = document.getElementById("screenPermission");
    const screenLoadingStream = document.getElementById("screenLoadingStream");
    const screenError = document.getElementById("screenError");
    const errorMessageText = document.getElementById("errorMessageText");
    
    // Camera Buttons
    const btnGrantPermission = document.getElementById("btnGrantPermission");
    const btnCapture = document.getElementById("btnCapture");
    const btnToggleCamera = document.getElementById("btnToggleCamera");
    const powerIcon = document.getElementById("powerIcon");

    // Camera Header Status Badge
    const cameraStatusDot = document.getElementById("cameraStatusDot");
    const cameraStatusText = document.getElementById("cameraStatusText");
    const cameraStatusBadge = document.getElementById("cameraStatusBadge");

    // Analysis Area Elements
    const capturedImage = document.getElementById("capturedImage");
    const previewPlaceholder = document.getElementById("previewPlaceholder");
    const scannerOverlay = document.getElementById("scannerOverlay");
    const btnAnalyze = document.getElementById("btnAnalyze");

    // Results Console Elements
    const resultStateAwaiting = document.getElementById("resultStateAwaiting");
    const resultStateLoading = document.getElementById("resultStateLoading");
    const resultStateSuccess = document.getElementById("resultStateSuccess");

    // Dynamic Result Card Elements
    const radialProgressBar = document.getElementById("radialProgressBar");
    const txtScorePercentage = document.getElementById("txtScorePercentage");
    const txtConfidenceDescription = document.getElementById("txtConfidenceDescription");
    const txtStatusLabel = document.getElementById("txtStatusLabel");
    const badgeStatusIcon = document.getElementById("badgeStatusIcon");
    const txtAnalysisSummary = document.getElementById("txtAnalysisSummary");
    const containerTags = document.getElementById("containerTags");
    const tableBodyDetails = document.getElementById("tableBodyDetails");

    // Accordion Elements
    const btnToggleJson = document.getElementById("btnToggleJson");
    const jsonContainer = document.getElementById("jsonContainer");
    const txtRawJson = document.getElementById("txtRawJson");
    const iconChevronJson = document.getElementById("iconChevronJson");

    // 3. State Management
    let stream = null;
    let cameraActive = false;
    let capturedImageData = null;

    // 4. Camera Controls

    // Check permissions and initialize camera on startup
    const startCamera = async () => {
        // Toggle UI elements to loading state
        setCameraStatus("connecting");
        showCameraScreen("loading");
        
        try {
            const constraints = {
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: "user"
                },
                audio: false
            };
            
            stream = await navigator.mediaDevices.getUserMedia(constraints);
            
            // Link stream to video element
            webcamVideo.srcObject = stream;
            
            // Wait for video metadata to load before playing
            webcamVideo.onloadedmetadata = () => {
                webcamVideo.play();
                showCameraScreen("video");
                setCameraStatus("active");
                cameraActive = true;
                btnCapture.removeAttribute("disabled");
                updatePowerButton(true);
            };
            
        } catch (error) {
            console.error("Camera Access Error:", error);
            let userFriendlyMsg = "Tidak dapat terhubung ke kamera.";
            
            if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
                userFriendlyMsg = "Akses kamera ditolak oleh pengguna. Harap berikan izin akses kamera di pengaturan peramban Anda.";
            } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
                userFriendlyMsg = "Perangkat kamera tidak ditemukan. Harap pastikan kamera eksternal terpasang dengan benar.";
            }
            
            handleCameraError(userFriendlyMsg);
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
        
        webcamVideo.srcObject = null;
        cameraActive = false;
        btnCapture.setAttribute("disabled", "true");
        setCameraStatus("inactive");
        showCameraScreen("permission");
        updatePowerButton(false);
    };

    const handleCameraError = (message) => {
        errorMessageText.textContent = message;
        setCameraStatus("error");
        showCameraScreen("error");
        updatePowerButton(false);
    };

    const setCameraStatus = (state) => {
        cameraStatusDot.className = "w-2 h-2 rounded-full transition-colors duration-300";
        cameraStatusBadge.className = "flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all duration-300";
        
        switch (state) {
            case "connecting":
                cameraStatusDot.classList.add("bg-amber-500");
                cameraStatusText.textContent = "Menghubungkan...";
                cameraStatusBadge.classList.add("bg-amber-500/5", "border-amber-500/20", "text-amber-400");
                liveIndicator.classList.add("hidden");
                liveIndicator.classList.remove("flex");
                break;
            case "active":
                cameraStatusDot.classList.add("bg-emerald-500");
                cameraStatusText.textContent = "Aktif";
                cameraStatusBadge.classList.add("bg-emerald-500/5", "border-emerald-500/20", "text-emerald-400");
                liveIndicator.classList.remove("hidden");
                liveIndicator.classList.add("flex");
                break;
            case "inactive":
                cameraStatusDot.classList.add("bg-slate-500");
                cameraStatusText.textContent = "Terputus";
                cameraStatusBadge.classList.add("bg-white/5", "border-white/5", "text-slate-400");
                liveIndicator.classList.add("hidden");
                liveIndicator.classList.remove("flex");
                break;
            case "error":
                cameraStatusDot.classList.add("bg-red-500");
                cameraStatusText.textContent = "Error";
                cameraStatusBadge.classList.add("bg-red-500/5", "border-red-500/20", "text-red-400");
                liveIndicator.classList.add("hidden");
                liveIndicator.classList.remove("flex");
                break;
        }
    };

    const showCameraScreen = (screenName) => {
        screenPermission.classList.add("hidden");
        screenLoadingStream.classList.add("hidden");
        screenError.classList.add("hidden");
        webcamVideo.classList.add("hidden");

        switch (screenName) {
            case "permission":
                screenPermission.classList.remove("hidden");
                break;
            case "loading":
                screenLoadingStream.classList.remove("hidden");
                break;
            case "error":
                screenError.classList.remove("hidden");
                break;
            case "video":
                webcamVideo.classList.remove("hidden");
                break;
        }
    };

    const updatePowerButton = (isActive) => {
        if (isActive) {
            powerIcon.classList.remove("text-slate-400");
            powerIcon.classList.add("text-red-500");
            btnToggleCamera.title = "Matikan Kamera";
        } else {
            powerIcon.classList.remove("text-red-500");
            powerIcon.classList.add("text-slate-400");
            btnToggleCamera.title = "Nyalakan Kamera";
        }
    };

    // 5. Capture Logic
    const captureFrame = () => {
        if (!cameraActive) return;

        const width = webcamVideo.videoWidth;
        const height = webcamVideo.videoHeight;
        
        if (width === 0 || height === 0) return;

        // Sync canvas size with video resolution
        captureCanvas.width = width;
        captureCanvas.height = height;
        
        const ctx = captureCanvas.getContext("2d");
        
        // Draw the current video frame onto the canvas
        ctx.drawImage(webcamVideo, 0, 0, width, height);
        
        // Export to Base64 image
        const dataUrl = captureCanvas.toDataURL("image/jpeg", 0.85);
        capturedImageData = dataUrl;

        // Render preview image
        capturedImage.src = dataUrl;
        capturedImage.classList.remove("hidden");
        previewPlaceholder.classList.add("hidden");

        // Enable Analyze button
        btnAnalyze.removeAttribute("disabled");

        // UI Feedback: Flash Animation
        capturedImage.classList.add("opacity-50");
        setTimeout(() => {
            capturedImage.classList.remove("opacity-50");
        }, 150);
        
        // Scroll slightly down on mobile to let user see captured frame
        if (window.innerWidth < 1024) {
            capturedImage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    };

    // 6. Simulated Async API Call
    /**
     * analyzeImage(imageData)
     * Placeholder untuk memanggil Vision API eksternal
     * Mensimulasikan jeda waktu server dan mengembalikan data JSON palsu
     */
    const analyzeImage = async (imageData) => {
        return new Promise((resolve, reject) => {
            // Jeda 2.5 detik untuk mensimulasikan latensi server internet
            setTimeout(() => {
                // Database mock templates untuk variasi hasil analisa
                const mockDatabases = [
                    {
                        status: "success",
                        confidenceScore: 94.6,
                        detectedObjects: ["Manusia", "Wajah", "Ekspresi Senang", "Kacamata", "Pencahayaan Dalam Ruangan"],
                        summary: "Vision AI berhasil memverifikasi keberadaan subjek manusia dengan ekspresi ramah (senang). Subjek terdeteksi mengenakan kacamata. Tingkat pencahayaan optimal dengan kontras yang seimbang.",
                        details: [
                            { parameter: "Deteksi Wajah", result: "Terdeteksi (1 Wajah)", confidence: "99.8%" },
                            { parameter: "Estimasi Ekspresi", result: "Senang / Friendly", confidence: "92.4%" },
                            { parameter: "Aksesoris Wajah", result: "Kacamata Baca", confidence: "96.5%" },
                            { parameter: "Kualitas Pencahayaan", result: "Optimal (Lux: 450)", confidence: "91.0%" }
                        ]
                    },
                    {
                        status: "success",
                        confidenceScore: 89.2,
                        detectedObjects: ["Manusia", "Wajah", "Ekspresi Netral", "Workspace", "Monitor Komputer"],
                        summary: "Analisis frame mendeteksi wajah dengan ekspresi netral atau fokus. Di latar belakang terdapat elemen lingkungan kerja indoor (workspace) dengan layar komputer. Kondisi backlight terpantau ringan namun dapat diabaikan.",
                        details: [
                            { parameter: "Deteksi Wajah", result: "Terdeteksi (1 Wajah)", confidence: "98.5%" },
                            { parameter: "Estimasi Ekspresi", result: "Fokus / Netral", confidence: "87.2%" },
                            { parameter: "Latar Belakang", result: "Workspace / Meja Kerja", confidence: "84.3%" },
                            { parameter: "Kualitas Kontras", result: "Cukup (Backlight Ringan)", confidence: "88.0%" }
                        ]
                    },
                    {
                        status: "success",
                        confidenceScore: 78.4,
                        detectedObjects: ["Tangan Manusia", "Smartphone", "Dokumen", "Pena"],
                        summary: "Deteksi Vision AI mengidentifikasi tangan yang memegang objek persegi panjang (smartphone) di atas permukaan dengan kertas dokumen atau buku tulis. Fokus lensa sangat tajam pada objek terdekat.",
                        details: [
                            { parameter: "Deteksi Objek", result: "Tangan & Smartphone", confidence: "91.2%" },
                            { parameter: "Klasifikasi Latar", result: "Dokumen Kertas", confidence: "79.5%" },
                            { parameter: "Kedalaman Bidang", result: "Makro / Dekat", confidence: "95.0%" },
                            { parameter: "Tingkat Kecerahan", result: "Redup (Perlu Tambahan Cahaya)", confidence: "72.4%" }
                        ]
                    }
                ];

                // Pilih mock data secara acak untuk mensimulasikan analisa dinamis sesungguhnya
                const randomIndex = Math.floor(Math.random() * mockDatabases.length);
                const mockResult = mockDatabases[randomIndex];
                
                // Tambahkan timestamp dinamis terkini
                mockResult.timestamp = new Date().toISOString();
                
                resolve(mockResult);
            }, 2500);
        });
    };

    // 7. Handle Image Analysis Flow
    const handleAnalysis = async () => {
        if (!capturedImageData) return;

        // Block UI inputs during analysis
        setFormDisabled(true);
        
        // Show scanning line overlay
        scannerOverlay.classList.remove("hidden");
        
        // Switch result states
        resultStateAwaiting.classList.add("hidden");
        resultStateSuccess.classList.add("hidden");
        resultStateLoading.classList.remove("hidden");

        try {
            // Call simulated API
            const resultData = await analyzeImage(capturedImageData);
            
            // Render results to HTML UI
            renderAnalysisResults(resultData);
            
            // Hide loading states
            resultStateLoading.classList.add("hidden");
            scannerOverlay.classList.add("hidden");
            
            // Show result dashboard
            resultStateSuccess.classList.remove("hidden");
            
            // Scroll results into view on mobile
            if (window.innerWidth < 1024) {
                resultStateSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }

        } catch (error) {
            console.error("Analysis Failed:", error);
            alert("Gagal melakukan analisa gambar. Harap ulangi beberapa saat lagi.");
            
            // Revert UI on failure
            resultStateLoading.classList.add("hidden");
            scannerOverlay.classList.add("hidden");
            resultStateAwaiting.classList.remove("hidden");
        } finally {
            // Re-enable UI inputs
            setFormDisabled(false);
        }
    };

    const setFormDisabled = (disable) => {
        if (disable) {
            btnCapture.setAttribute("disabled", "true");
            btnToggleCamera.setAttribute("disabled", "true");
            btnAnalyze.setAttribute("disabled", "true");
            btnAnalyze.innerHTML = `
                <div class="w-4 h-4 loader-circle"></div>
                Menganalisis...
            `;
        } else {
            if (cameraActive) btnCapture.removeAttribute("disabled");
            btnToggleCamera.removeAttribute("disabled");
            btnAnalyze.removeAttribute("disabled");
            btnAnalyze.innerHTML = `
                <i data-lucide="brain-circuit" class="w-5 h-5"></i>
                Analisa Gambar
            `;
            // Reinitialize icons in button
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    };

    const renderAnalysisResults = (data) => {
        // 1. Render Score Meter (Radial circle animation)
        const score = data.confidenceScore;
        txtScorePercentage.textContent = `${score.toFixed(1)}%`;
        
        // Circular progress calculations
        const radius = 36;
        const circumference = 2 * Math.PI * radius; // 226.195
        const offset = circumference - (score / 100) * circumference;
        
        // Apply dashoffset animation
        radialProgressBar.style.strokeDashoffset = offset;

        // Dynamic Confidence description
        if (score >= 90) {
            txtConfidenceDescription.textContent = "Deteksi Sangat Akurat (A+)";
            txtConfidenceDescription.className = "text-sm font-bold text-cyan-400";
        } else if (score >= 80) {
            txtConfidenceDescription.textContent = "Deteksi Optimal (B)";
            txtConfidenceDescription.className = "text-sm font-bold text-purple-400";
        } else {
            txtConfidenceDescription.textContent = "Deteksi Menengah (C)";
            txtConfidenceDescription.className = "text-sm font-bold text-amber-400";
        }

        // 2. Render Status Badge
        if (data.status === "success") {
            txtStatusLabel.textContent = "SUKSES";
            txtStatusLabel.className = "text-xs font-bold text-emerald-400";
            badgeStatusIcon.className = "w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400";
            badgeStatusIcon.innerHTML = `<i data-lucide="check-circle" class="w-5 h-5"></i>`;
        } else {
            txtStatusLabel.textContent = "GAGAL";
            txtStatusLabel.className = "text-xs font-bold text-red-400";
            badgeStatusIcon.className = "w-8 h-8 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400";
            badgeStatusIcon.innerHTML = `<i data-lucide="x-circle" class="w-5 h-5"></i>`;
        }

        // 3. Render Summary Text
        txtAnalysisSummary.textContent = data.summary;

        // 4. Render Detected Tags (badges)
        containerTags.innerHTML = "";
        data.detectedObjects.forEach((tag, index) => {
            const badge = document.createElement("span");
            
            // Distinct styling for tags (alternate gradients)
            let gradientClass = "from-cyan-500/10 to-blue-500/10 text-cyan-300 border-cyan-500/20";
            if (index % 3 === 1) {
                gradientClass = "from-purple-500/10 to-indigo-500/10 text-purple-300 border-purple-500/20";
            } else if (index % 3 === 2) {
                gradientClass = "from-indigo-500/10 to-pink-500/10 text-indigo-300 border-indigo-500/20";
            }
            
            badge.className = `px-3 py-1 text-xs font-semibold rounded-full bg-gradient-to-r border ${gradientClass} transition-all duration-300 hover:scale-105 select-none`;
            badge.textContent = tag;
            containerTags.appendChild(badge);
        });

        // 5. Render Detail Parameters Table Rows
        tableBodyDetails.innerHTML = "";
        data.details.forEach(row => {
            const tr = document.createElement("tr");
            tr.className = "border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors duration-150";
            
            tr.innerHTML = `
                <td class="py-3 font-medium text-slate-400">${row.parameter}</td>
                <td class="py-3 text-slate-200 font-semibold">${row.result}</td>
                <td class="py-3 text-right font-mono font-bold text-cyan-400">${row.confidence}</td>
            `;
            tableBodyDetails.appendChild(tr);
        });

        // 6. Render Raw JSON Accordion Code
        txtRawJson.textContent = JSON.stringify(data, null, 4);

        // Reinitialize newly added Lucide icons in success screen
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    };

    // 8. Event Listeners Wiring
    
    // Request permission manually
    btnGrantPermission.addEventListener("click", () => {
        startCamera();
    });

    // Capture image
    btnCapture.addEventListener("click", () => {
        captureFrame();
    });

    // Toggle Camera stream on/off
    btnToggleCamera.addEventListener("click", () => {
        if (cameraActive) {
            stopCamera();
        } else {
            startCamera();
        }
    });

    // Run AI analysis
    btnAnalyze.addEventListener("click", () => {
        handleAnalysis();
    });

    // Toggle raw JSON response accordion
    btnToggleJson.addEventListener("click", () => {
        const isHidden = jsonContainer.classList.contains("hidden");
        
        if (isHidden) {
            jsonContainer.classList.remove("hidden");
            iconChevronJson.style.transform = "rotate(180deg)";
            
            // Scroll accordion into view smoothly
            jsonContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            jsonContainer.classList.add("hidden");
            iconChevronJson.style.transform = "rotate(0deg)";
        }
    });

    // 9. Startup initialization
    // Automatically attempt camera startup on page load
    startCamera();
});
