// Edit page specific JavaScript
// This file handles upload functionality and initializes the edit page

// Initialize edit page
document.addEventListener('DOMContentLoaded', function() {
    // Wait for docs.js to load
    setTimeout(function() {
        // Set up upload form
        const uploadForm = document.getElementById('uploadForm');
        if (uploadForm) {
            uploadForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                const fileInput = document.getElementById('fileInput');
                const files = fileInput.files;
                
                if (!files || files.length === 0) {
                    document.getElementById('uploadStatus').textContent = 'Please select at least one file to upload.';
                    document.getElementById('uploadStatus').className = 'upload-status error';
                    return;
                }
                
                await uploadDocument(files);
            });
        }
        
        // Set up add category button
        const addCategoryBtn = document.getElementById('addCategoryBtn');
        if (addCategoryBtn) {
            addCategoryBtn.addEventListener('click', addNewCategory);
        }
        
        // Allow Enter key to add category
        const newCategoryInput = document.getElementById('newCategoryInput');
        if (newCategoryInput) {
            newCategoryInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    addNewCategory();
                }
            });
        }
        
        // Override uploadDocument to redirect after successful upload
        if (typeof window.uploadDocument === 'function') {
            const originalUploadDocument = window.uploadDocument;
            window.uploadDocument = async function(files) {
                await originalUploadDocument(files);
                // After successful upload, redirect to docs page
                const uploadStatus = document.getElementById('uploadStatus');
                if (uploadStatus && uploadStatus.className.includes('success')) {
                    setTimeout(() => {
                        window.location.href = '/docs';
                    }, 2000);
                }
            };
        }
    }, 100);
});

