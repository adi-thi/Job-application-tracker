// 1. Strings MUST be inside quotes ''
const SUPABASE_URL = 'https://tsecjuewgssefnmmeiqc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRzZWNqdWV3Z3NzZWZubW1laXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNzU3NzEsImV4cCI6MjA5MDk1MTc3MX0.0PA6FJocwH_-mAp0usQc9nTVQ_vw_Mfx7A7TN-nrSqM';

console.log("Checking Supabase Variables...");

// Check if they are still the default placeholders
if (SUPABASE_URL.includes('YOUR_') || SUPABASE_ANON_KEY.includes('YOUR_')) {
    console.warn("⚠️ Supabase Client is using placeholder values!");
}

try {
    // 2. Initialize using the variables defined above
    if (window.supabase) {
        window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log("✅ Supabase Client initialized successfully.");
    } else {
        console.error("❌ Supabase library (window.supabase) is not loaded. Make sure the script tag is in your HTML.");
    }
} catch (error) {
    console.error("❌ Failed to initialize Supabase client:", error.message);
}