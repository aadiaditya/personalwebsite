// Edit page specific JavaScript
// This file handles upload functionality and initializes the edit page

// Initialize edit page
document.addEventListener('DOMContentLoaded', function() {
    // Set up password button click handler
    const passwordButton = document.getElementById('passwordButton');
    const passwordInput = document.getElementById('passwordInput');
    
    if (passwordButton) {
        passwordButton.addEventListener('click', function() {
            if (typeof window.checkPassword === 'function') {
                window.checkPassword();
            } else {
                console.error('checkPassword function not available');
            }
        });
    }
    
    // Allow Enter key to submit password
    if (passwordInput) {
        passwordInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.checkPassword === 'function') {
                    window.checkPassword();
                }
            }
        });
    }
    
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
                
                if (typeof window.uploadDocument === 'function') {
                    await window.uploadDocument(files);
                }
            });
        }
        
        // Set up add category button
        const addCategoryBtn = document.getElementById('addCategoryBtn');
        if (addCategoryBtn) {
            addCategoryBtn.addEventListener('click', function() {
                if (typeof window.addNewCategory === 'function') {
                    window.addNewCategory();
                }
            });
        }
        
        // Allow Enter key to add category
        const newCategoryInput = document.getElementById('newCategoryInput');
        if (newCategoryInput) {
            newCategoryInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (typeof window.addNewCategory === 'function') {
                        window.addNewCategory();
                    }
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

