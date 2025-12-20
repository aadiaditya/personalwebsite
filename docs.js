// Supabase configuration
// Replace these with your actual Supabase credentials
const SUPABASE_URL = 'https://linvgxwvlhhycokxddcd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxpbnZneHd2bGhoeWNva3hkZGNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUwNjU1OTAsImV4cCI6MjA4MDY0MTU5MH0.d7QcYlizqw1QwsKH1M1Kpc03popSFgmmO1Lll_C8yig';

// Password for accessing documents (you can change this)
// In production, consider using environment variables or a more secure method
const DOCS_PASSWORD = 'Aadi@9999';

// Bucket name in Supabase Storage (create this in your Supabase dashboard)
const BUCKET_NAME = 'personal-docs';
const METADATA_TABLE = 'document_metadata';

let isAuthenticated = false;
let supabaseClient;
let allDocuments = []; // Store all documents for searching
let allCategories = new Set(['Immigration', 'Masters', 'Job Documents', 'W2 Forms', 'Personal']); // Default categories
let activeCategory = 'All'; // Currently selected category filter
let currentPage = 1; // Current page number
let itemsPerPage = 10; // Number of documents per page
let currentDocuments = []; // Currently displayed documents (after filtering/search)

// Initialize Supabase client
function initSupabase() {
    try {
        // The UMD build exposes supabase as a global object
        if (typeof window.supabase !== 'undefined' && window.supabase.createClient) {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            console.log('Supabase initialized successfully');
            return true;
        }
    } catch (e) {
        console.error('Error initializing Supabase:', e);
    }
    return false;
}

// Wait for everything to load
window.addEventListener('load', function() {
    // Try to initialize Supabase
    if (!initSupabase()) {
        // Retry a few times in case script is still loading
        let attempts = 0;
        const maxAttempts = 20;
        const checkInterval = setInterval(function() {
            attempts++;
            if (initSupabase() || attempts >= maxAttempts) {
                clearInterval(checkInterval);
                if (!supabaseClient) {
                    console.error('Supabase library not loaded. Please check the script tag.');
                } else {
                    // After Supabase is initialized, check auth status
                    setTimeout(function() {
                        checkAuthStatus();
                    }, 100);
                }
            }
        }, 100);
    } else {
        // Supabase initialized immediately, check auth status
        setTimeout(function() {
            checkAuthStatus();
        }, 100);
    }
});

// Also try on DOMContentLoaded as fallback
document.addEventListener('DOMContentLoaded', function() {
    if (!supabaseClient) {
        initSupabase();
    }
    
    // Check if user is already authenticated (wait for Supabase if needed)
    setTimeout(function() {
        if (supabaseClient && checkAuthStatus()) {
            // User is already authenticated, documents will load automatically
            return;
        }
    }, 200);
    
    // Set up password input Enter key handler
    const passwordInput = document.getElementById('passwordInput');
    if (passwordInput) {
        passwordInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                checkPassword();
            }
        });
    }
    
    // Set up password button click handler
    const passwordButton = document.getElementById('passwordButton');
    if (passwordButton) {
        passwordButton.addEventListener('click', function() {
            checkPassword();
        });
    }
    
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
    
    // Set up modal close functionality
    const modal = document.getElementById('documentModal');
    const modalClose = document.querySelector('.modal-close');
    
    if (modalClose) {
        modalClose.addEventListener('click', function() {
            closeModal();
        });
    }
    
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeModal();
            }
        });
    }
    
    // Close modal on Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal && modal.style.display === 'block') {
            closeModal();
        }
    });
    
    // Set up search functionality
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearch');
    
    if (searchInput) {
        // Real-time search as user types
        searchInput.addEventListener('input', function(e) {
            searchDocuments(e.target.value);
        });
        
        // Also search on Enter key
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchDocuments(e.target.value);
            }
        });
    }
    
    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', clearSearch);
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
});

// Check if user is already authenticated (from sessionStorage)
function checkAuthStatus() {
    const authStatus = sessionStorage.getItem('docsAuthenticated');
    if (authStatus === 'true') {
        isAuthenticated = true;
        const passwordForm = document.getElementById('passwordForm');
        const docsList = document.getElementById('docsList');
        if (passwordForm) passwordForm.style.display = 'none';
        if (docsList) docsList.classList.add('active');
        
        // Check if we're on edit page (has uploadSection) or docs page
        const uploadSection = document.getElementById('uploadSection');
        if (uploadSection) {
            // Edit page - just load categories
            loadCategoryCheckboxes();
        } else {
            // Docs page - load documents
            loadCategoryCheckboxes();
            loadDocuments();
        }
        return true;
    }
    return false;
}

// Check if password is correct
function checkPassword() {
    console.log('checkPassword called');
    const passwordInput = document.getElementById('passwordInput');
    const errorMessage = document.getElementById('errorMessage');
    
    if (!passwordInput) {
        console.error('Password input not found');
        return;
    }
    
    const password = passwordInput.value;
    console.log('Password entered:', password ? '***' : '(empty)');
    console.log('Supabase initialized:', !!supabaseClient);
    
    if (!supabaseClient) {
        errorMessage.textContent = 'Error: Supabase not initialized. Please wait a moment and try again, or refresh the page.';
        errorMessage.style.display = 'block';
        return;
    }
    
    if (password === DOCS_PASSWORD) {
        console.log('Password correct, showing documents');
        isAuthenticated = true;
        // Store authentication in sessionStorage (persists until browser tab is closed)
        sessionStorage.setItem('docsAuthenticated', 'true');
        const passwordForm = document.getElementById('passwordForm');
        const docsList = document.getElementById('docsList');
        if (passwordForm) passwordForm.style.display = 'none';
        if (docsList) docsList.classList.add('active');
        
        // Check if we're on edit page (has uploadSection) or docs page
        const uploadSection = document.getElementById('uploadSection');
        if (uploadSection) {
            // Edit page - just load categories
            loadCategoryCheckboxes();
        } else {
            // Docs page - load documents
            loadCategoryCheckboxes();
            loadDocuments();
        }
    } else {
        console.log('Password incorrect');
        errorMessage.textContent = 'Incorrect password. Please try again.';
        errorMessage.style.display = 'block';
        passwordInput.value = '';
    }
}


// Load categories and render checkboxes
function loadCategoryCheckboxes() {
    const container = document.getElementById('categoryCheckboxes');
    if (!container) return;
    
    // Check if we're on the edit page (has upload section)
    const isEditPage = document.getElementById('uploadSection') !== null;
    
    container.innerHTML = Array.from(allCategories).sort().map(category => {
        // Escape category name for use in onclick
        const escapedCategory = category.replace(/'/g, "\\'").replace(/"/g, '&quot;');
        const deleteButton = isEditPage ? `
            <button type="button" class="delete-category-btn" onclick="deleteCategory('${escapedCategory}')" title="Delete category">
                ×
            </button>
        ` : '';
        
        return `
        <label class="category-checkbox-label">
            <input type="checkbox" value="${category}" class="category-checkbox">
            <span>${category}</span>
            ${deleteButton}
        </label>
    `;
    }).join('');
}

// Delete category
function deleteCategory(categoryName) {
    // Show confirmation
    if (!confirm(`Are you sure you want to delete the category "${categoryName}"?\n\nNote: This will not remove the category from existing documents, but you won't be able to assign it to new documents.`)) {
        return;
    }
    
    // Remove from allCategories set
    allCategories.delete(categoryName);
    
    // Reload checkboxes
    loadCategoryCheckboxes();
    
    // If on docs page, also reload category tabs
    const categoryTabs = document.getElementById('categoryTabs');
    if (categoryTabs) {
        renderCategoryTabs();
    }
}

// Add new category
function addNewCategory() {
    const input = document.getElementById('newCategoryInput');
    const newCategory = input.value.trim();
    
    if (!newCategory) {
        alert('Please enter a category name');
        return;
    }
    
    if (allCategories.has(newCategory)) {
        alert('Category already exists');
        return;
    }
    
    allCategories.add(newCategory);
    loadCategoryCheckboxes();
    input.value = '';
}

// Get selected categories from checkboxes
function getSelectedCategories() {
    const checkboxes = document.querySelectorAll('.category-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

// Load document metadata from database
async function loadDocumentMetadata() {
    try {
        const { data, error } = await supabaseClient
            .from(METADATA_TABLE)
            .select('*');
        
        if (error) {
            console.warn('Metadata table error (may not exist yet):', error);
            // Return empty array if table doesn't exist or has permission issues
            return [];
        }
        
        // Extract all unique categories from existing documents
        if (data) {
            data.forEach(doc => {
                if (doc.categories && Array.isArray(doc.categories)) {
                    doc.categories.forEach(cat => allCategories.add(cat));
                }
            });
        }
        
        return data || [];
    } catch (error) {
        console.warn('Error loading metadata (continuing without categories):', error);
        return [];
    }
}

// Save document metadata to database
async function saveDocumentMetadata(fileName, categories, description = '') {
    try {
        const { data, error} = await supabaseClient
            .from(METADATA_TABLE)
            .insert([{
                file_name: fileName,
                categories: categories,
                description: description
            }]);
        
        if (error) throw error;
        return true;
    } catch (error) {
        console.error('Error saving metadata:', error);
        return false;
    }
}

// Load documents from Supabase Storage
async function loadDocuments() {
    if (!supabaseClient) {
        console.error('Supabase not initialized');
        document.getElementById('loading').style.display = 'none';
        document.getElementById('documents').innerHTML = '<p style="text-align: center; color: #C86A4B; padding: 20px;">Error: Supabase not initialized. Please refresh the page.</p>';
        return;
    }
    
    currentPage = 1; // Reset to first page when loading documents
    const loadingDiv = document.getElementById('loading');
    const documentsDiv = document.getElementById('documents');
    
    try {
        // Load metadata first (non-blocking if it fails)
        const metadata = await loadDocumentMetadata();
        const metadataMap = {};
        if (metadata && metadata.length > 0) {
            metadata.forEach(m => {
                metadataMap[m.file_name] = {
                    categories: m.categories || [],
                    description: m.description || ''
                };
            });
        }
        
        // List all files in the bucket
        const { data, error } = await supabaseClient.storage
            .from(BUCKET_NAME)
            .list('', {
                limit: 100,
                offset: 0,
                sortBy: { column: 'name', order: 'asc' }
            });

        if (error) {
            console.error('Storage error:', error);
            throw error;
        }

        loadingDiv.style.display = 'none';

        if (!data || data.length === 0) {
            documentsDiv.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No documents found.</p>';
            return;
        }

        // Generate download URLs for each file
        const docItems = await Promise.all(
            data.map(async (file) => {
                const { data: urlData, error: urlError } = await supabaseClient.storage
                    .from(BUCKET_NAME)
                    .createSignedUrl(file.name, 3600); // URL valid for 1 hour

                if (urlError) {
                    console.error('Error creating signed URL for', file.name, urlError);
                    return null;
                }

                const fileMetadata = metadataMap[file.name] || { categories: [], description: '' };
                return {
                    name: file.name,
                    url: urlData.signedUrl,
                    size: formatFileSize(file.metadata?.size || 0),
                    categories: fileMetadata.categories || [],
                    description: fileMetadata.description || ''
                };
            })
        );

        // Filter out any null items and store in global variable
        const validDocs = docItems.filter(doc => doc !== null);
        allDocuments = validDocs; // Store for search functionality
        
        if (validDocs.length === 0) {
            documentsDiv.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Error loading documents.</p>';
            return;
        }

        // Load category checkboxes and tabs
        loadCategoryCheckboxes();
        renderCategoryTabs();
        
        // Render documents
        renderDocuments(validDocs);
    } catch (error) {
        console.error('Error loading documents:', error);
        loadingDiv.style.display = 'none';
        documentsDiv.innerHTML = `
            <p style="text-align: center; color: #C86A4B; padding: 20px;">
                Error loading documents. Please check your Supabase configuration.
            </p>
        `;
    }
}

// Render category tabs
function renderCategoryTabs() {
    const tabsContainer = document.getElementById('categoryTabs');
    if (!tabsContainer) return;
    
    const categories = ['All', ...Array.from(allCategories).sort()];
    
    tabsContainer.innerHTML = categories.map(category => {
        // Escape special characters for use in data attribute
        const escapedCategory = category.replace(/"/g, '&quot;');
        // Normalize comparison for active state (trim and normalize whitespace)
        const normalizedCategory = category.trim().toLowerCase();
        const normalizedActive = (activeCategory || '').trim().toLowerCase();
        const isActive = normalizedCategory === normalizedActive;
        // Use data attribute instead of inline onclick for better handling of special characters
        return `
        <button class="category-tab ${isActive ? 'active' : ''}" 
                data-category="${escapedCategory}">
            ${category}
        </button>
    `;
    }).join('');
    
    // Add event listeners to all category tabs
    const categoryTabs = tabsContainer.querySelectorAll('.category-tab');
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Get category from data attribute (getAttribute automatically decodes HTML entities)
            const category = this.getAttribute('data-category');
            filterByCategory(category);
        });
    });
}

// Filter documents by category
function filterByCategory(category) {
    // Normalize the category name (trim and decode HTML entities if any)
    activeCategory = category.trim();
    currentPage = 1; // Reset to first page when filtering
    renderCategoryTabs();
    
    if (category === 'All') {
        renderDocuments(allDocuments);
    } else {
        // Normalize category name for comparison (trim whitespace, handle special characters)
        const normalizedCategory = category.trim();
        
        const filtered = allDocuments.filter(doc => {
            if (!doc.categories || !Array.isArray(doc.categories)) {
                return false;
            }
            // Check if any category matches (case-insensitive and trimmed)
            return doc.categories.some(cat => {
                const normalizedCat = String(cat).trim();
                return normalizedCat === normalizedCategory || 
                       normalizedCat.toLowerCase() === normalizedCategory.toLowerCase();
            });
        });
        
        console.log(`Filtering by category: "${category}"`);
        console.log(`Found ${filtered.length} documents`);
        console.log('All categories in documents:', allDocuments.map(d => ({ name: d.name, categories: d.categories })));
        
        renderDocuments(filtered);
    }
}

// Render documents function with pagination
function renderDocuments(docs) {
    const documentsDiv = document.getElementById('documents');
    const paginationDiv = document.getElementById('pagination');
    
    // Store current documents for pagination
    currentDocuments = docs;
    
    // Reset to page 1 if current page is out of bounds
    const totalPages = Math.ceil(docs.length / itemsPerPage);
    if (currentPage > totalPages && totalPages > 0) {
        currentPage = 1;
    }
    
    if (docs.length === 0) {
        documentsDiv.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No documents found.</p>';
        if (paginationDiv) paginationDiv.innerHTML = '';
        return;
    }

    // Calculate pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedDocs = docs.slice(startIndex, endIndex);
    
    // Render documents for current page
    documentsDiv.innerHTML = paginatedDocs
        .map(doc => {
            const fileExtension = doc.name.split('.').pop().toLowerCase();
            const canView = ['pdf', 'jpg', 'jpeg', 'png'].includes(fileExtension);
            // Escape quotes in filename for onclick attributes
            const escapedName = doc.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const escapedUrl = doc.url.replace(/'/g, "\\'");
            
            // Render categories
            const categoriesHTML = doc.categories && doc.categories.length > 0
                ? `<div class="doc-categories">
                    ${doc.categories.map(cat => `<span class="category-tag">${cat}</span>`).join('')}
                   </div>`
                : '';
            
            // Render description (escape HTML to prevent XSS)
            const escapedDescription = doc.description
                ? doc.description.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;')
                : '';
            const descriptionHTML = escapedDescription
                ? `<div class="doc-description">
                    <p>${escapedDescription}</p>
                   </div>`
                : '';
            
            return `
            <div class="doc-item">
                <div class="doc-info">
                    <h3>${doc.name}</h3>
                    ${doc.size ? `<p style="color: #666; font-size: 0.9em; margin-top: 5px;">${doc.size}</p>` : ''}
                    ${descriptionHTML}
                    ${categoriesHTML}
                </div>
                <div class="doc-actions">
                    ${canView ? `<button onclick="viewDocument('${escapedName}', '${escapedUrl}', '${fileExtension}')" class="view-btn">View</button>` : ''}
                    <button onclick="downloadDocument('${escapedName}', '${escapedUrl}')" class="download-btn">Download</button>
                    <button onclick="deleteDocument('${escapedName}')" class="delete-btn">Delete</button>
                </div>
            </div>
        `;
        })
        .join('');
    
    // Render pagination controls
    if (paginationDiv) {
        renderPagination(totalPages, docs.length);
    }
}

// Render pagination controls
function renderPagination(totalPages, totalDocs) {
    const paginationDiv = document.getElementById('pagination');
    if (!paginationDiv) return;
    
    if (totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }
    
    const startDoc = (currentPage - 1) * itemsPerPage + 1;
    const endDoc = Math.min(currentPage * itemsPerPage, totalDocs);
    
    let paginationHTML = `
        <div class="pagination-info">
            Showing ${startDoc}-${endDoc} of ${totalDocs} documents
        </div>
        <div class="pagination-controls">
    `;
    
    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button class="pagination-btn" onclick="goToPage(${currentPage - 1})">‹ Previous</button>`;
    } else {
        paginationHTML += `<button class="pagination-btn disabled" disabled>‹ Previous</button>`;
    }
    
    // Page numbers
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    // Adjust if we're near the end
    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    // First page
    if (startPage > 1) {
        paginationHTML += `<button class="pagination-btn" onclick="goToPage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
    }
    
    // Page number buttons
    for (let i = startPage; i <= endPage; i++) {
        if (i === currentPage) {
            paginationHTML += `<button class="pagination-btn active">${i}</button>`;
        } else {
            paginationHTML += `<button class="pagination-btn" onclick="goToPage(${i})">${i}</button>`;
        }
    }
    
    // Last page
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
        paginationHTML += `<button class="pagination-btn" onclick="goToPage(${totalPages})">${totalPages}</button>`;
    }
    
    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button class="pagination-btn" onclick="goToPage(${currentPage + 1})">Next ›</button>`;
    } else {
        paginationHTML += `<button class="pagination-btn disabled" disabled>Next ›</button>`;
    }
    
    paginationHTML += `</div>`;
    paginationDiv.innerHTML = paginationHTML;
}

// Go to specific page
function goToPage(page) {
    currentPage = page;
    renderDocuments(currentDocuments);
    // Scroll to top of documents
    const documentsDiv = document.getElementById('documents');
    if (documentsDiv) {
        documentsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// Normalize text for flexible matching (remove special chars, convert to lowercase)
function normalizeText(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '') // Remove all non-alphanumeric characters
        .trim();
}

// Calculate similarity score for a single text field
function calculateTextSimilarity(searchTerm, text) {
    const normalizedSearch = normalizeText(searchTerm);
    const normalizedText = normalizeText(text);
    
    // Exact match after normalization - highest priority
    if (normalizedText.includes(normalizedSearch)) {
        // Calculate position-based score (earlier matches score higher)
        const position = normalizedText.indexOf(normalizedSearch);
        const positionScore = 100 - (position / normalizedText.length) * 10;
        return positionScore;
    }
    
    // If search term is very short (1-2 chars), require exact match only
    if (normalizedSearch.length <= 2) {
        return 0;
    }
    
    // For longer searches, check if all characters exist in order with reasonable gaps
    let searchIndex = 0;
    let lastMatchIndex = -1;
    let totalGap = 0;
    
    for (let i = 0; i < normalizedText.length && searchIndex < normalizedSearch.length; i++) {
        if (normalizedText[i] === normalizedSearch[searchIndex]) {
            if (lastMatchIndex >= 0) {
                const gap = i - lastMatchIndex - 1;
                totalGap += gap;
            }
            lastMatchIndex = i;
            searchIndex++;
        }
    }
    
    // If all characters were found in order
    if (searchIndex === normalizedSearch.length) {
        // Calculate score based on how close together the matches are
        const avgGap = totalGap / (normalizedSearch.length - 1 || 1);
        
        // Only return a score if gaps are reasonable (average gap < 3 characters)
        if (avgGap < 3) {
            const matchRatio = normalizedSearch.length / normalizedText.length;
            const gapPenalty = Math.max(0, 1 - (avgGap / 10));
            return matchRatio * gapPenalty * 60; // Max 60% for sequential matches
        }
    }
    
    return 0;
}

// Calculate similarity score between search term and document (name + description)
function calculateSimilarity(searchTerm, documentName, documentDescription) {
    // Calculate scores for name and description separately
    const nameScore = calculateTextSimilarity(searchTerm, documentName);
    const descriptionScore = documentDescription 
        ? calculateTextSimilarity(searchTerm, documentDescription) 
        : 0;
    
    // If found in name, prioritize it (name matches are more important)
    // If found in description, use that score with a slight reduction
    if (nameScore > 0 && descriptionScore > 0) {
        // Found in both - use the higher score with a bonus
        return Math.max(nameScore, descriptionScore * 0.85) + 5;
    } else if (nameScore > 0) {
        // Found only in name
        return nameScore;
    } else if (descriptionScore > 0) {
        // Found only in description - reduce score slightly
        return descriptionScore * 0.85;
    }
    
    return 0;
}

// Search documents function with flexible matching (searches both name and description)
function searchDocuments(query) {
    const searchResults = document.getElementById('searchResults');
    const clearBtn = document.getElementById('clearSearch');
    
    if (!query || query.trim() === '') {
        // Show all documents if search is empty
        currentPage = 1; // Reset to first page
        renderDocuments(allDocuments);
        if (searchResults) searchResults.textContent = '';
        if (clearBtn) clearBtn.style.display = 'none';
        return;
    }
    
    const searchTerm = query.trim();
    currentPage = 1; // Reset to first page when searching
    
    // Calculate similarity scores for all documents (including description)
    const docsWithScores = allDocuments.map(doc => ({
        ...doc,
        score: calculateSimilarity(searchTerm, doc.name, doc.description || '')
    }));
    
    // Filter documents with score > 0 and sort by score (highest first)
    const filteredDocs = docsWithScores
        .filter(doc => doc.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(({ score, ...doc }) => doc); // Remove score from final results
    
    // Show search results count
    if (searchResults) {
        if (filteredDocs.length > 0) {
            searchResults.textContent = `Found ${filteredDocs.length} document(s) matching "${query}"`;
            searchResults.className = 'search-results';
        } else {
            searchResults.textContent = `No documents found matching "${query}"`;
            searchResults.className = 'search-results no-results';
        }
    }
    
    // Show clear button
    if (clearBtn) clearBtn.style.display = 'inline-block';
    
    // Render filtered documents
    renderDocuments(filteredDocs);
}

// Clear search function
function clearSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    const clearBtn = document.getElementById('clearSearch');
    
    searchInput.value = '';
    searchResults.textContent = '';
    clearBtn.style.display = 'none';
    renderDocuments(allDocuments);
}

// Format file size to human-readable format
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Upload document(s) to Supabase Storage
async function uploadDocument(files) {
    if (!supabaseClient) {
        alert('Supabase not initialized. Please refresh the page.');
        return;
    }
    
    const uploadStatus = document.getElementById('uploadStatus');
    const uploadBtn = document.getElementById('uploadBtn');
    const fileInput = document.getElementById('fileInput');
    
    // Convert FileList to Array
    const filesArray = Array.from(files);
    
    if (filesArray.length === 0) {
        uploadStatus.textContent = 'Please select at least one file to upload.';
        uploadStatus.className = 'upload-status error';
        return;
    }
    
    // Get selected categories and description
    const selectedCategories = getSelectedCategories();
    const descriptionInput = document.getElementById('descriptionInput');
    const description = descriptionInput ? descriptionInput.value.trim() : '';
    
    // Show uploading status
    uploadBtn.disabled = true;
    uploadBtn.textContent = `Uploading ${filesArray.length} file(s)...`;
    uploadStatus.textContent = `Uploading ${filesArray.length} file(s)...`;
    uploadStatus.className = 'upload-status uploading';
    
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    // Upload files one by one
    for (let i = 0; i < filesArray.length; i++) {
        const file = filesArray[i];
        uploadStatus.textContent = `Uploading ${i + 1}/${filesArray.length}: ${file.name}...`;
        
        try {
            // Upload file to Supabase Storage
            const { data, error } = await supabaseClient.storage
                .from(BUCKET_NAME)
                .upload(file.name, file, {
                    cacheControl: '3600',
                    upsert: false // Set to true if you want to overwrite existing files
                });

            if (error) {
                // Check if file already exists
                if (error.message.includes('already exists')) {
                    errors.push(`${file.name}: File already exists`);
                } else {
                    errors.push(`${file.name}: ${error.message}`);
                }
                errorCount++;
            } else {
                // Save metadata to database (use description for first file, empty for others if multiple)
                const fileDescription = (i === 0) ? description : '';
                await saveDocumentMetadata(file.name, selectedCategories, fileDescription);
                successCount++;
            }
        } catch (error) {
            console.error('Error uploading file:', file.name, error);
            errors.push(`${file.name}: ${error.message || 'Upload failed'}`);
            errorCount++;
        }
    }

    // Show final status
    if (successCount > 0 && errorCount === 0) {
        uploadStatus.textContent = `✓ Successfully uploaded ${successCount} file(s)!`;
        uploadStatus.className = 'upload-status success';
    } else if (successCount > 0 && errorCount > 0) {
        uploadStatus.textContent = `✓ Uploaded ${successCount} file(s), ${errorCount} failed. Check console for details.`;
        uploadStatus.className = 'upload-status error';
        console.error('Upload errors:', errors);
    } else {
        uploadStatus.textContent = `✗ Failed to upload files. ${errors.join('; ')}`;
        uploadStatus.className = 'upload-status error';
    }
    
    // Clear file input and description
    fileInput.value = '';
    if (descriptionInput) descriptionInput.value = '';
    
    // Reload documents list (only if not on edit page)
    setTimeout(() => {
        // Check if we're on edit page - if so, redirect to docs page after success
        const uploadSection = document.getElementById('uploadSection');
        if (uploadSection && successCount > 0 && errorCount === 0) {
            // On edit page, redirect to docs page after successful upload
            setTimeout(() => {
                window.location.href = '/docs';
            }, 2000);
        } else if (!uploadSection) {
            // On docs page, reload documents
            loadDocuments();
        }
        uploadStatus.textContent = '';
        uploadStatus.className = 'upload-status';
    }, 2000);

    uploadBtn.disabled = false;
    uploadBtn.textContent = 'Upload Files';
}

// Download document directly to system
async function downloadDocument(fileName, fileUrl) {
    try {
        // Show loading indicator
        const button = event.target;
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = 'Downloading...';
        
        // Fetch the file as a blob
        const response = await fetch(fileUrl);
        if (!response.ok) {
            throw new Error('Failed to fetch file');
        }
        
        const blob = await response.blob();
        
        // Create a temporary URL for the blob
        const blobUrl = window.URL.createObjectURL(blob);
        
        // Create a temporary anchor element and trigger download
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        
        // Clean up
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
        
        // Restore button
        button.disabled = false;
        button.textContent = originalText;
    } catch (error) {
        console.error('Error downloading file:', error);
        alert('Failed to download file. Please try again.');
        const button = event.target;
        button.disabled = false;
        button.textContent = 'Download';
    }
}

// View document in modal
function viewDocument(fileName, fileUrl, fileExtension) {
    const modal = document.getElementById('documentModal');
    const modalBody = document.getElementById('modalBody');
    
    if (!modal || !modalBody) return;
    
    modalBody.innerHTML = '<div class="loading">Loading document...</div>';
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
    
    // Load document based on file type
    if (fileExtension === 'pdf') {
        modalBody.innerHTML = `
            <h3 style="margin-bottom: 15px; color: #C86A4B;">${fileName}</h3>
            <iframe src="${fileUrl}" style="width: 100%; height: 80vh; border: none;"></iframe>
        `;
    } else if (['jpg', 'jpeg', 'png'].includes(fileExtension)) {
        modalBody.innerHTML = `
            <h3 style="margin-bottom: 15px; color: #C86A4B;">${fileName}</h3>
            <img src="${fileUrl}" alt="${fileName}" style="max-width: 100%; max-height: 80vh; display: block; margin: 0 auto;">
        `;
    } else {
        modalBody.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <p style="color: #666; margin-bottom: 20px;">Preview not available for this file type.</p>
                <a href="${fileUrl}" download="${fileName}" class="download-btn">Download ${fileName}</a>
            </div>
        `;
    }
}

// Close modal
function closeModal() {
    const modal = document.getElementById('documentModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto'; // Restore scrolling
    }
}

// Show confirmation modal
function showConfirmModal(message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    const messageEl = document.getElementById('confirmMessage');
    const cancelBtn = document.getElementById('confirmCancel');
    const okBtn = document.getElementById('confirmOk');
    
    messageEl.textContent = message;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    
    // Remove existing event listeners by cloning
    const newCancelBtn = cancelBtn.cloneNode(true);
    const newOkBtn = okBtn.cloneNode(true);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
    okBtn.parentNode.replaceChild(newOkBtn, okBtn);
    
    // Add new event listeners
    newCancelBtn.addEventListener('click', function() {
        closeConfirmModal();
    });
    
    newOkBtn.addEventListener('click', function() {
        closeConfirmModal();
        onConfirm();
    });
    
    // Close on backdrop click
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeConfirmModal();
        }
    });
    
    // Close on Escape key
    const escapeHandler = function(e) {
        if (e.key === 'Escape') {
            closeConfirmModal();
            document.removeEventListener('keydown', escapeHandler);
        }
    };
    document.addEventListener('keydown', escapeHandler);
}

// Close confirmation modal
function closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Delete document from Supabase Storage
async function deleteDocument(fileName) {
    if (!supabaseClient) {
        alert('Supabase not initialized. Please refresh the page.');
        return;
    }
    
    showConfirmModal(`Are you sure you want to delete "${fileName}"?`, async function() {
        try {
            const { error } = await supabaseClient.storage
                .from(BUCKET_NAME)
                .remove([fileName]);

            if (error) {
                throw error;
            }

            // Also delete metadata from database
            try {
                await supabaseClient
                    .from(METADATA_TABLE)
                    .delete()
                    .eq('file_name', fileName);
            } catch (metaError) {
                console.warn('Error deleting metadata:', metaError);
                // Continue even if metadata deletion fails
            }

            // Reload documents list
            loadDocuments();
        } catch (error) {
            console.error('Error deleting file:', error);
            alert(`Error deleting file: ${error.message}`);
        }
    });
}


