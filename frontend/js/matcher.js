document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('supabaseToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const API_BASE = 'http://localhost:8080/api/jobs/match';
    const authHeaders = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    // UI Elements
    const resumeText = document.getElementById('resumeText');
    const jobDescText = document.getElementById('jobDescText');
    const matchBtn = document.getElementById('matchBtn');
    const resultCard = document.getElementById('resultCard');
    const matchResult = document.getElementById('matchResult');

    // Theme logic
    const darkModeToggle = document.getElementById('darkModeToggle');
    const htmlElement = document.documentElement;
    const isDark = localStorage.getItem('darkMode') === 'true';
    if(isDark) {
        darkModeToggle.checked = true;
        htmlElement.setAttribute('data-bs-theme', 'dark');
    }
    
    darkModeToggle.addEventListener('change', (e) => {
        const dark = e.target.checked;
        htmlElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
        localStorage.setItem('darkMode', dark);
    });

    matchBtn.addEventListener('click', async () => {
        const resume = resumeText.value.trim();
        const jobDescription = jobDescText.value.trim();

        if (!resume || !jobDescription) {
            alert("Please paste both your resume and the job description to continue.");
            return;
        }

        // Loading state
        matchBtn.disabled = true;
        matchBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Translating with Gemini...`;
        resultCard.classList.add('d-none');
        matchResult.innerHTML = '';

        try {
            const res = await fetch(API_BASE, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ resume, jobDescription })
            });

            if (!res.ok) {
                let errStr = "Failed to match. Verify your Gemini API key in backend application.properties.";
                try {
                    const errData = await res.json();
                    if(errData.error) errStr = errData.error;
                }catch(e) {}
                throw new Error(errStr);
            }

            // Backend returns a JSON string, Spring boot parses our exact text
            const data = await res.text();
            
            // Render markdown nicely using marked.js
            resultCard.classList.remove('d-none');
            
            if (typeof marked !== 'undefined') {
                matchResult.innerHTML = marked.parse(data);
            } else {
                matchResult.innerText = data;
            }
            
            // Scroll to results
            resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });

        } catch (error) {
            alert(error.message);
        } finally {
            // Restore original button state
            matchBtn.disabled = false;
            matchBtn.innerHTML = `⚡ Generate Match Report`;
        }
    });
});
